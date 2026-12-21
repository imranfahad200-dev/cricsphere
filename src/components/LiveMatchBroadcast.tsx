import React, { useState, useEffect, useCallback } from 'react';
import {
  CricketMatch,
  DetailedBall,
  UserRole,
  WicketType,
} from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { authService } from '../services/authService';
import { db } from '../services/db';
import { boardService } from '../services/boardService';
import { formatCapitalizedPlayerName, normalizeManualPlayerName } from '../utils/playerName';
import { ScorecardView } from './ScorecardView';
import { ShareMatchModal } from './ShareMatchModal';
import { BroadcastOverlayModal } from './BroadcastOverlayModal';
import { SponsorAdSlot } from './sponsors/SponsorAdSlot';
import { MatchWorkflowModal } from './MatchWorkflowModal';
import { ProScoringConsole } from './scoring/ProScoringConsole';
import { formatDeliveryBadge } from '../utils/deliveryNotation';
import { CricSphereGraphicsStudio } from './broadcast/CricSphereGraphicsStudio';
import { Back3DButton } from './common/Back3DButton';
import {
  Radio,
  Share2,
  Tv,
  RotateCcw,
  ArrowRightLeft,
  Flame,
  Award,
  Shield,
  Activity,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  Eye,
  CheckCircle,
  X,
  Volume2,
  VolumeX,
  Plus,
  Play,
  RefreshCw,
  RotateCw,
  Info,
  Users,
  UserPlus,
  Trophy,
  Building,
  BarChart2,
  FileText,
  MoreHorizontal,
  Sparkles,
  Zap,
  Target,
} from 'lucide-react';

interface LiveMatchBroadcastProps {
  matchId?: string;
  scorerToken?: string;
  isPublicView?: boolean;
  currentRole?: UserRole;
  onExitPublicView?: () => void;
  onBackToDashboard?: () => void;
  onOpenTournamentHub?: () => void;
  onBackToBoard?: (boardId: string) => void;
  onScoringModeChange?: (isScoringActive: boolean) => void;
  onOpenAdvertising?: (matchId: string) => void;
}

export const LiveMatchBroadcast: React.FC<LiveMatchBroadcastProps> = ({
  matchId,
  scorerToken,
  isPublicView = false,
  currentRole = 'coach',
  onExitPublicView,
  onBackToDashboard,
  onOpenTournamentHub,
  onBackToBoard,
  onScoringModeChange,
  onOpenAdvertising,
}) => {
  const getPlayerName = (id: string): string => {
    if (!id) return '';
    const p = boardService.getPlayerById(id) || db.getPlayer(id);
    if (p?.name) return p.name;
    const resolved = cricketEngine.getPlayerName(id, match);
    if (resolved && resolved !== id) return resolved;
    return id.replace(/^(ply|rwp|lqe|ijs)-/, 'Player ');
  };

  if (matchId && scorerToken) {
    cricketEngine.setMatchScorerToken(matchId, scorerToken);
  }

  const [match, setMatch] = useState<CricketMatch | undefined>(() => {
    if (matchId) return cricketEngine.getMatch(matchId);
    return cricketEngine.getLiveMatches()[0] || cricketEngine.getMatches()[0];
  });

  const isSetupNeeded = (m?: CricketMatch): boolean => {
    if (!m) return false;
    return (
      m.status === 'Fixture' ||
      !m.toss ||
      m.workflowStep === 'squad_selection' ||
      m.workflowStep === 'toss' ||
      m.workflowStep === 'openers_selection'
    );
  };

  const [activeTab, setActiveTab] = useState<'live_feed' | 'scorecard' | 'commentary' | 'info' | 'graphics_studio'>('live_feed');
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isBroadcastOverlayModalOpen, setIsBroadcastOverlayModalOpen] = useState(false);
  const [isScorerOpen, setIsScorerOpen] = useState(!isPublicView);
  const [activeScorersCount, setActiveScorersCount] = useState<number>(1);
  const [isCoScorerMode, setIsCoScorerMode] = useState<boolean>(Boolean(scorerToken));
  const [isHydratingMatch, setIsHydratingMatch] = useState<boolean>(Boolean(matchId && scorerToken));
  const [isWorkflowModalOpen, setIsWorkflowModalOpen] = useState(() => {
    if (isPublicView) return false;
    const targetMatch = matchId ? cricketEngine.getMatch(matchId) : (cricketEngine.getLiveMatches()[0] || cricketEngine.getMatches()[0]);
    return isSetupNeeded(targetMatch);
  });

  // Wicket Modal State
  const [isWicketModalOpen, setIsWicketModalOpen] = useState(false);
  const [wicketType, setWicketType] = useState<WicketType>('Caught');
  const [selectedFielderId, setSelectedFielderId] = useState<string>('');
  const [fielderNameInput, setFielderNameInput] = useState<string>('');
  const [selectedOutPlayerId, setSelectedOutPlayerId] = useState<string>('');
  const [selectedNewBatsmanId, setSelectedNewBatsmanId] = useState<string>('');
  const [newBatsmanNameInput, setNewBatsmanNameInput] = useState<string>('');

  // Over Completion Modal State
  const [isOverChangeModalOpen, setIsOverChangeModalOpen] = useState(false);
  const [selectedNextBowlerId, setSelectedNextBowlerId] = useState<string>('');
  const [nextBowlerNameInput, setNextBowlerNameInput] = useState<string>('');

  // 2nd Innings Openers Setup Modal State
  const [isInningsBreakModalOpen, setIsInningsBreakModalOpen] = useState(false);
  const [inn2StrikerId, setInn2StrikerId] = useState<string>('');
  const [inn2NonStrikerId, setInn2NonStrikerId] = useState<string>('');
  const [inn2BowlerId, setInn2BowlerId] = useState<string>('');
  const [inn2StrikerName, setInn2StrikerName] = useState<string>('');
  const [inn2NonStrikerName, setInn2NonStrikerName] = useState<string>('');
  const [inn2BowlerName, setInn2BowlerName] = useState<string>('');

  // Quick Jump to 2nd Innings (Manual Target) Modal State
  const [isTargetJumpModalOpen, setIsTargetJumpModalOpen] = useState(false);
  const [targetJumpRuns, setTargetJumpRuns] = useState<string>('');
  const [targetJumpWickets, setTargetJumpWickets] = useState<string>('');
  const [targetJumpOvers, setTargetJumpOvers] = useState<string>('');
  const [targetJumpChasingSide, setTargetJumpChasingSide] = useState<'teamA' | 'teamB'>('teamB');

  // Active Extras selection panel ('wide' | 'noball' | 'bye' | 'legbye' | null)
  const [activeExtraType, setActiveExtraType] = useState<'wide' | 'noball' | 'bye' | 'legbye' | null>(null);

  // Additional Scoring Console Modals
  const [isPartnershipModalOpen, setIsPartnershipModalOpen] = useState(false);
  const [isExtrasModalOpen, setIsExtrasModalOpen] = useState(false);
  const [isMoreOptionsOpen, setIsMoreOptionsOpen] = useState(false);
  const [isRetireModalOpen, setIsRetireModalOpen] = useState(false);
  const [retirePlayerId, setRetirePlayerId] = useState<string>('');
  const [retireReason, setRetireReason] = useState<'Retired Hurt' | 'Retired Out'>('Retired Hurt');
  const [retireNewBatsmanId, setRetireNewBatsmanId] = useState<string>('');
  const [retireNewBatsmanNameInput, setRetireNewBatsmanNameInput] = useState<string>('');
  const [isAddPlayerModalOpen, setIsAddPlayerModalOpen] = useState(false);
  const [addPlayerSide, setAddPlayerSide] = useState<'batting' | 'bowling'>('batting');
  const [manualPlayerNameInput, setManualPlayerNameInput] = useState<string>('');
  const [manualPlayerRoleInput, setManualPlayerRoleInput] = useState<'Batter' | 'Bowler' | 'All-rounder'>('All-rounder');
  const [addPlayerFeedback, setAddPlayerFeedback] = useState<string | null>(null);
  const [customRunCount, setCustomRunCount] = useState<number>(5);
  const [strikeSwapNotice, setStrikeSwapNotice] = useState<string | null>(null);

  // Notification / Alert Message
  const [alertMsg, setAlertMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  // Live Scoring Overlays (Scorecard, Stats/Commentary, Info) - Keeps scorer on the current page
  const [isScorecardModalOpen, setIsScorecardModalOpen] = useState(false);
  const [isCommentaryModalOpen, setIsCommentaryModalOpen] = useState(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const lastAppliedSyncSeqRef = React.useRef<number>(Number(match?.syncSeq || 0));

  // Non-blocking immediate server sync with Second Scorer conflict reconciliation
  const syncMatchInBackground = useCallback((targetMatchId: string, options?: { isUndo?: boolean }) => {
    setTimeout(async () => {
      try {
        const res = await cricketEngine.syncMatchNow(targetMatchId, options);
        if (res.conflict && res.match) {
          lastAppliedSyncSeqRef.current = Number(res.match.syncSeq || 0);
          setMatch({ ...res.match });
          setAlertMsg({
            type: 'success',
            text: 'Co-scorer synced latest delivery. Resumed from last input!',
          });
          setTimeout(() => setAlertMsg(null), 3000);
        } else if (res.revoked) {
          setAlertMsg({
            type: 'error',
            text: res.error || 'Second Scorer link revoked by match creator.',
          });
        } else if (res.ok && res.match) {
          lastAppliedSyncSeqRef.current = Number(res.match.syncSeq || 0);
        }
      } catch {
        // Offline changes retained safely in cricketEngine / localStorage
      }
    }, 30);
  }, []);

  // Manual Refresh Handler - pulls latest match state immediately without navigating away
  const handleManualRefresh = useCallback(async () => {
    if (!match?.id || isRefreshing) return;
    setIsRefreshing(true);
    try {
      const latest = await cricketEngine.fetchMatchLatestState(
        match.id,
        scorerToken || cricketEngine.getMatchScorerToken(match.id)
      );
      if (latest) {
        lastAppliedSyncSeqRef.current = Number(latest.syncSeq || 0);
        setMatch({ ...latest });
      }
      setAlertMsg({ type: 'success', text: 'Live match state refreshed successfully.' });
      setTimeout(() => setAlertMsg(null), 2500);
    } catch {
      // Offline fallback
    } finally {
      setTimeout(() => {
        setIsRefreshing(false);
      }, 400);
    }
  }, [match?.id, isRefreshing, scorerToken]);

  // Initial hydration + Second Scorer Join when matchId / scorerToken arrives
  useEffect(() => {
    if (!matchId) return;
    let cancelled = false;

    const effectiveToken = scorerToken || cricketEngine.getMatchScorerToken(matchId);
    const localFound = cricketEngine.getMatch(matchId);
    if (localFound) {
      setMatch(localFound);
      lastAppliedSyncSeqRef.current = Number(localFound.syncSeq || 0);
      if (!isPublicView && isSetupNeeded(localFound)) {
        setIsWorkflowModalOpen(true);
      } else {
        setIsWorkflowModalOpen(false);
      }
    }

    const hydrateFromServer = async () => {
      if (effectiveToken) {
        setIsHydratingMatch(true);
        try {
          const joined = await cricketEngine.joinMatchAsCoScorer(matchId, effectiveToken);
          if (cancelled) return;
          setIsCoScorerMode(joined.role === 'co_scorer');
          setMatch({ ...joined.match });
          lastAppliedSyncSeqRef.current = Number(joined.match.syncSeq || 0);
          setIsWorkflowModalOpen(!isPublicView && isSetupNeeded(joined.match));
          const currInn =
            joined.match.currentInningsNumber === 1
              ? joined.match.innings1
              : joined.match.innings2 || joined.match.innings1;
          setAlertMsg({
            type: 'success',
            text: `Second Scorer Connected • Resumed at ${currInn?.totalRuns || 0}/${currInn?.wickets || 0} (${currInn?.oversBowled || '0.0'} ov)`,
          });
          setTimeout(() => setAlertMsg(null), 4500);
          setIsHydratingMatch(false);
          return;
        } catch (err: any) {
          if (cancelled) return;
          setAlertMsg({
            type: 'error',
            text: err?.message || 'Second Scorer link expired or invalid.',
          });
          setIsHydratingMatch(false);
        }
      }

      const remote = await cricketEngine.fetchMatchLatestState(matchId);
      if (!cancelled && remote) {
        setMatch({ ...remote });
        lastAppliedSyncSeqRef.current = Number(remote.syncSeq || 0);
        setIsWorkflowModalOpen(!isPublicView && isSetupNeeded(remote));
      }
      if (!cancelled) setIsHydratingMatch(false);
    };

    hydrateFromServer();
    return () => {
      cancelled = true;
    };
  }, [matchId, scorerToken, isPublicView]);

  // Subscribe to engine
  useEffect(() => {
    const unsub = cricketEngine.subscribe(() => {
      if (match?.id) {
        const updated = cricketEngine.getMatch(match.id);
        if (updated) setMatch({ ...updated });
      }
    });
    return () => unsub();
  }, [match?.id]);

  // Real-Time Co-Scorer WebSocket Sync + Polling Resilience Fallback
  useEffect(() => {
    if (!match?.id || typeof window === 'undefined') return;
    const activeMatchId = match.id;
    const activeToken = scorerToken || cricketEngine.getMatchScorerToken(activeMatchId) || '';
    const authTok = authService.getToken() || '';

    let ws: WebSocket | null = null;
    let reconnectTimer: any = null;
    let isUnmounted = false;
    let reconnectDelay = 1200;

    const applyIncomingServerMatch = (rawMatch: any, event?: any) => {
      if (!rawMatch) return;
      const serverMatch = cricketEngine.sanitizeMatch(rawMatch);
      const incomingSeq = Number(serverMatch.syncSeq || 0);
      const isUndo = Boolean(event?.isUndo);

      setMatch((prev) => {
        if (!prev) {
          lastAppliedSyncSeqRef.current = incomingSeq;
          cricketEngine.updateMatchState(serverMatch, { persistImmediately: true, syncToServer: false });
          return serverMatch;
        }
        const prevSeq = Number(prev.syncSeq || 0);
        const prevInnings = prev.currentInningsNumber === 1 ? prev.innings1 : prev.innings2;
        const serverInnings = serverMatch.currentInningsNumber === 1 ? serverMatch.innings1 : serverMatch.innings2;
        const prevBalls = (prev.innings1?.balls?.length || 0) + (prev.innings2?.balls?.length || 0);
        const serverBalls = (serverMatch.innings1?.balls?.length || 0) + (serverMatch.innings2?.balls?.length || 0);
        const serverTime = new Date(serverMatch.lastUpdated).getTime();
        const prevTime = prev?.lastUpdated ? new Date(prev.lastUpdated).getTime() : 0;

        if (!isUndo && serverBalls < prevBalls) {
          return prev;
        }

        const shouldAdopt =
          isUndo ||
          incomingSeq > Math.max(prevSeq, lastAppliedSyncSeqRef.current) ||
          serverBalls > prevBalls ||
          (incomingSeq === prevSeq && serverTime > prevTime);

        if (shouldAdopt) {
          lastAppliedSyncSeqRef.current = Math.max(incomingSeq, lastAppliedSyncSeqRef.current);
          cricketEngine.updateMatchState(serverMatch, { persistImmediately: true, syncToServer: false });
          if (serverBalls !== prevBalls && event?.scoredBy?.name && !isPublicView) {
            setAlertMsg({
              type: 'success',
              text: `${event.scoredBy.name}: ${serverInnings?.totalRuns || 0}/${serverInnings?.wickets || 0} (${serverInnings?.oversBowled || '0.0'} ov)`,
            });
            setTimeout(() => setAlertMsg(null), 2200);
          }
          if (!isSetupNeeded(serverMatch)) {
            setIsWorkflowModalOpen(false);
          }
          return serverMatch;
        }
        return prev;
      });
    };

    const connectWs = () => {
      if (isUnmounted) return;
      try {
        const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const qs = new URLSearchParams({ matchId: activeMatchId });
        if (activeToken) qs.set('scorerToken', activeToken);
        if (authTok) qs.set('authToken', authTok);

        ws = new WebSocket(`${wsProto}//${window.location.host}/api/matches/ws?${qs.toString()}`);
        ws.onopen = () => {
          reconnectDelay = 1200;
        };
        ws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(evt.data);
            if (typeof msg.activeScorersCount === 'number') {
              setActiveScorersCount(Math.max(1, msg.activeScorersCount));
            }
            if (msg.type === 'SCORER_LINK_REVOKED') {
              if (activeToken) {
                cricketEngine.clearMatchScorerToken(activeMatchId);
                setAlertMsg({
                  type: 'error',
                  text: 'Second Scorer access link was revoked by the match creator.',
                });
              }
              return;
            }
            if (msg.type === 'MATCH_SYNC_STATE' || msg.type === 'MATCH_STATE_UPDATED') {
              if (msg.match) {
                applyIncomingServerMatch(msg.match, msg.event);
              }
            }
          } catch {
            // Ignore malformed WS frame
          }
        };
        ws.onclose = () => {
          if (isUnmounted) return;
          reconnectTimer = setTimeout(connectWs, reconnectDelay);
          reconnectDelay = Math.min(reconnectDelay * 1.8, 8000);
        };
        ws.onerror = () => {
          ws?.close();
        };
      } catch {
        // Fallback polling remains active below
      }
    };

    connectWs();

    const interval = setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) return;
      cricketEngine.fetchMatchLatestState(activeMatchId, activeToken || undefined).then((remote) => {
        if (remote) {
          applyIncomingServerMatch(remote);
        }
      });
    }, 3500);

    return () => {
      isUnmounted = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      clearInterval(interval);
      if (ws) {
        try {
          ws.close();
        } catch {
          // Ignore close error
        }
      }
    };
  }, [match?.id, scorerToken, isPublicView]);

  if (!match) {
    return (
      <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-2xl text-white">
        <Radio className="w-12 h-12 text-slate-600 mx-auto mb-3" />
        <h3 className="text-lg font-bold">
          {isHydratingMatch ? 'Connecting Second Scorer Session...' : 'No Active Match Found'}
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          {isHydratingMatch
            ? 'Loading latest balls, batters, and bowler from first scorer...'
            : 'Please return to the Match Hub to select or schedule a fixture.'}
        </p>
        {!isHydratingMatch && onBackToDashboard && (
          <div className="mt-4 flex justify-center">
            <Back3DButton onClick={onBackToDashboard} label="Back" />
          </div>
        )}
      </div>
    );
  }

  const currentInnings = match.currentInningsNumber === 1 ? match.innings1 : (match.innings2 || match.innings1);
  const battingSquad = currentInnings?.battingTeamId === match.teamA?.teamId ? match.teamA : match.teamB;
  const bowlingSquad = currentInnings?.bowlingTeamId === match.teamA?.teamId ? match.teamA : match.teamB;

  // Active Batsmen safely derived
  const striker = currentInnings?.batsmen?.find((b) => b.playerId === currentInnings.currentStrikerId && !b.isOut) || currentInnings?.batsmen?.[0];
  const nonStriker = currentInnings?.batsmen?.find((b) => b.playerId === currentInnings.currentNonStrikerId && !b.isOut) || currentInnings?.batsmen?.[1];
  const currentBowler = currentInnings?.bowlers?.find((bw) => bw.playerId === currentInnings.currentBowlerId) || currentInnings?.bowlers?.[0];

  // Run Rates
  const [ovStr, ballStr] = (currentInnings?.oversBowled || '0.0').split('.');
  const oversCompleted = parseInt(ovStr || '0', 10) + (parseInt(ballStr || '0', 10) / 6);
  const crr = oversCompleted > 0 && currentInnings?.totalRuns ? (currentInnings.totalRuns / oversCompleted).toFixed(2) : '0.00';

  let rrr = 'N/A';
  let ballsRemaining = 0;
  let runsNeeded = 0;
  if (currentInnings?.target) {
    runsNeeded = currentInnings.target - currentInnings.totalRuns;
    const totalBalls = (currentInnings.maxOvers || 20) * 6;
    ballsRemaining = Math.max(0, totalBalls - (currentInnings.legalBallsBowled || 0));
    if (ballsRemaining > 0 && runsNeeded > 0) {
      rrr = ((runsNeeded / ballsRemaining) * 6).toFixed(2);
    } else if (runsNeeded <= 0) {
      rrr = '0.00';
    }
  }

  // Scoring Handler - zero lag, local-first synchronous UI update
  const handleScoreBall = (
    batterRuns: number,
    extraType?: any,
    extraRuns: number = 0,
    extraOptions?: { byeRuns?: number; legByeRuns?: number; isBoundary?: boolean; shotZone?: string }
  ) => {
    try {
      setAlertMsg(null);
      const lastRecordedBall = currentInnings?.balls?.[currentInnings.balls.length - 1];
      if (
        currentInnings &&
        !currentInnings.isCompleted &&
        currentInnings.lastBallCompletedOver &&
        lastRecordedBall &&
        lastRecordedBall.bowlerId === currentInnings.currentBowlerId
      ) {
        setSelectedNextBowlerId('');
        setNextBowlerNameInput('');
        setIsOverChangeModalOpen(true);
        setAlertMsg({
          type: 'error',
          text: 'Over complete! Please select or enter the next bowler before scoring the new over.',
        });
        return;
      }

      const updated = cricketEngine.recordBall(match.id, {
        batterRuns,
        extraType,
        extraRuns,
        byeRuns: extraOptions?.byeRuns,
        legByeRuns: extraOptions?.legByeRuns,
        isBoundary: extraOptions?.isBoundary,
        shotZone: extraOptions?.shotZone,
      });

      if (updated) {
        setMatch({ ...updated });
      } else {
        const fresh = cricketEngine.getMatch(match.id);
        if (fresh) setMatch({ ...fresh });
      }

      // Non-blocking background server sync
      syncMatchInBackground(match.id);

      // Check if over ended: strictly ICC compliant via updatedInnings.lastBallCompletedOver
      const updatedInnings = updated?.currentInningsNumber === 1 ? updated?.innings1 : updated?.innings2;
      if (
        updatedInnings &&
        !updatedInnings.isCompleted &&
        updatedInnings.lastBallCompletedOver
      ) {
        setSelectedNextBowlerId('');
        setNextBowlerNameInput('');
        setIsOverChangeModalOpen(true);
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Scoring error' });
    }
  };

  // Manual Add Player to Match during Scoring
  const handleAddManualPlayerDuringMatch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanName = normalizeManualPlayerName(manualPlayerNameInput);
    if (!cleanName) {
      setAlertMsg({ type: 'error', text: 'Please enter a player name.' });
      return;
    }
    try {
      const res = cricketEngine.addManualPlayerToMatch(
        match.id,
        addPlayerSide,
        cleanName,
        manualPlayerRoleInput
      );
      setMatch({ ...res.match });
      syncMatchInBackground(match.id);
      setManualPlayerNameInput('');
      setAddPlayerFeedback(
        `Added ${res.name} to ${addPlayerSide === 'batting' ? battingSquad.teamName : bowlingSquad.teamName}`
      );
      setTimeout(() => setAddPlayerFeedback(null), 2500);
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Failed to add player' });
    }
  };

  // Confirm Wicket
  const handleConfirmWicket = () => {
    if (!selectedOutPlayerId) {
      setAlertMsg({ type: 'error', text: 'Please select which player was dismissed.' });
      return;
    }

    const typedNewBatter = normalizeManualPlayerName(newBatsmanNameInput);
    let finalNewBatsmanId = selectedNewBatsmanId;
    let finalNewBatsmanName = selectedNewBatsmanId ? getPlayerName(selectedNewBatsmanId) : '';

    if (typedNewBatter) {
      const alreadyAtCrease = currentInnings.batsmen.some(
        (b) => !b.isOut && b.name.trim().toLowerCase() === typedNewBatter.toLowerCase()
      );
      if (alreadyAtCrease) {
        setAlertMsg({ type: 'error', text: `${typedNewBatter} is already batting at the crease.` });
        return;
      }
      const addedBatter = cricketEngine.addManualPlayerToMatch(
        match.id,
        'batting',
        typedNewBatter,
        'Batter'
      );
      finalNewBatsmanId = addedBatter.playerId;
      finalNewBatsmanName = addedBatter.name;
    }

    if (!finalNewBatsmanId && currentInnings.wickets + 1 < match.rules.playingXISize - 1) {
      setAlertMsg({ type: 'error', text: 'Please enter or select the incoming batsman.' });
      return;
    }

    try {
      const lastRecordedBall = currentInnings?.balls?.[currentInnings.balls.length - 1];
      if (
        currentInnings &&
        !currentInnings.isCompleted &&
        currentInnings.lastBallCompletedOver &&
        lastRecordedBall &&
        lastRecordedBall.bowlerId === currentInnings.currentBowlerId
      ) {
        setIsWicketModalOpen(false);
        setSelectedNextBowlerId('');
        setNextBowlerNameInput('');
        setIsOverChangeModalOpen(true);
        setAlertMsg({
          type: 'error',
          text: 'Over complete! Please select or enter the next bowler before scoring the new over.',
        });
        return;
      }

      const outPlayer = currentInnings.batsmen.find((b) => b.playerId === selectedOutPlayerId);

      let finalFielderId = selectedFielderId || undefined;
      let finalFielderName = selectedFielderId ? getPlayerName(selectedFielderId) : undefined;
      const typedFielder = normalizeManualPlayerName(fielderNameInput);
      if (typedFielder && (wicketType === 'Caught' || wicketType === 'Run Out' || wicketType === 'Stumped')) {
        const addedFielder = cricketEngine.addManualPlayerToMatch(
          match.id,
          'bowling',
          typedFielder,
          'All-rounder'
        );
        finalFielderId = addedFielder.playerId;
        finalFielderName = addedFielder.name;
      }

      const updated = cricketEngine.recordBall(match.id, {
        batterRuns: 0,
        isWicket: true,
        wicketDetails: {
          type: wicketType,
          outPlayerId: selectedOutPlayerId,
          outPlayerName: outPlayer?.name || 'Batsman',
          fielderId: finalFielderId,
          fielderName: finalFielderName,
        },
        newBatsmanId: finalNewBatsmanId || undefined,
        newBatsmanName: finalNewBatsmanName || undefined,
      });

      if (updated) {
        setMatch({ ...updated });
      } else {
        const fresh = cricketEngine.getMatch(match.id);
        if (fresh) setMatch({ ...fresh });
      }
      syncMatchInBackground(match.id);

      setIsWicketModalOpen(false);
      setSelectedFielderId('');
      setFielderNameInput('');
      setSelectedNewBatsmanId('');
      setNewBatsmanNameInput('');

      // Check if wicket fell on the 6th legal delivery to complete over
      const updatedInnings = updated?.currentInningsNumber === 1 ? updated?.innings1 : updated?.innings2;
      if (
        updatedInnings &&
        !updatedInnings.isCompleted &&
        updatedInnings.lastBallCompletedOver
      ) {
        setSelectedNextBowlerId('');
        setNextBowlerNameInput('');
        setIsOverChangeModalOpen(true);
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Failed to record wicket' });
    }
  };

  // Bowler Change
  const handleConfirmBowlerChange = () => {
    const typedBowler = normalizeManualPlayerName(nextBowlerNameInput);
    let resolvedBowlerId = selectedNextBowlerId;

    if (typedBowler) {
      const addedBowler = cricketEngine.addManualPlayerToMatch(
        match.id,
        'bowling',
        typedBowler,
        'Bowler'
      );
      resolvedBowlerId = addedBowler.playerId;
    }

    if (!resolvedBowlerId) {
      setAlertMsg({ type: 'error', text: 'Please enter or select the next bowler.' });
      return;
    }
    const quota = cricketEngine.getBowlerQuotaStatus(match, resolvedBowlerId);
    if (!quota.isEligible) {
      setAlertMsg({ type: 'error', text: `Ineligible Bowler: ${quota.statusText}` });
      return;
    }
    try {
      cricketEngine.changeBowler(match.id, resolvedBowlerId);
      const fresh = cricketEngine.getMatch(match.id);
      if (fresh) setMatch({ ...fresh });
      syncMatchInBackground(match.id);
      setIsOverChangeModalOpen(false);
      setSelectedNextBowlerId('');
      setNextBowlerNameInput('');
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Invalid bowler selection' });
    }
  };

  // Start 2nd Innings Openers
  const handleStartSecondInnings = () => {
    const teamAIsBattingFirst = match.battingFirstTeamId === match.teamA?.teamId;
    const chaseBattingSide: 'A' | 'B' = teamAIsBattingFirst ? 'B' : 'A';
    const chaseBowlingSide: 'A' | 'B' = teamAIsBattingFirst ? 'A' : 'B';

    const sName = normalizeManualPlayerName(inn2StrikerName);
    const nsName = normalizeManualPlayerName(inn2NonStrikerName);
    const bwName = normalizeManualPlayerName(inn2BowlerName);

    let finalStrikerId = inn2StrikerId;
    let finalNonStrikerId = inn2NonStrikerId;
    let finalBowlerId = inn2BowlerId;

    if (sName) {
      finalStrikerId = cricketEngine.addManualPlayerToMatch(match.id, chaseBattingSide, sName, 'Batter').playerId;
    }
    if (nsName) {
      finalNonStrikerId = cricketEngine.addManualPlayerToMatch(match.id, chaseBattingSide, nsName, 'Batter').playerId;
    }
    if (bwName) {
      finalBowlerId = cricketEngine.addManualPlayerToMatch(match.id, chaseBowlingSide, bwName, 'Bowler').playerId;
    }

    if (!finalStrikerId || !finalNonStrikerId || !finalBowlerId) {
      setAlertMsg({ type: 'error', text: 'Please enter or select both opening batsmen and the opening bowler.' });
      return;
    }
    if (finalStrikerId === finalNonStrikerId) {
      setAlertMsg({ type: 'error', text: 'Striker and Non-Striker must be different players.' });
      return;
    }
    try {
      cricketEngine.setOpeners(match.id, finalStrikerId, finalNonStrikerId, finalBowlerId);
      const fresh = cricketEngine.getMatch(match.id);
      if (fresh) setMatch({ ...fresh });
      syncMatchInBackground(match.id);
      setIsInningsBreakModalOpen(false);
      setInn2StrikerId('');
      setInn2NonStrikerId('');
      setInn2BowlerId('');
      setInn2StrikerName('');
      setInn2NonStrikerName('');
      setInn2BowlerName('');
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Failed to start 2nd innings' });
    }
  };

  // Open simple modal to jump directly into 2nd innings with a manual target
  const openTargetJumpModal = () => {
    const teamAIsBattingFirst = match.battingFirstTeamId === match.teamA?.teamId;
    setTargetJumpChasingSide(match.battingFirstTeamId ? (teamAIsBattingFirst ? 'teamB' : 'teamA') : 'teamB');
    setTargetJumpRuns(match.innings1.totalRuns > 0 ? String(match.innings1.totalRuns + 1) : '');
    setTargetJumpWickets(match.innings1.wickets > 0 ? String(match.innings1.wickets) : '');
    setTargetJumpOvers(`${match.totalOvers}.0`);
    setIsMoreOptionsOpen(false);
    setIsWorkflowModalOpen(false);
    setIsTargetJumpModalOpen(true);
  };

  const handleConfirmTargetJump = (e: React.FormEvent) => {
    e.preventDefault();
    const targetVal = parseInt(targetJumpRuns, 10);
    if (!Number.isFinite(targetVal) || targetVal < 1) {
      setAlertMsg({ type: 'error', text: 'Please enter a valid target score (1 or more runs).' });
      return;
    }
    const wktsVal = targetJumpWickets.trim() === '' ? 0 : Math.min(10, Math.max(0, parseInt(targetJumpWickets, 10) || 0));
    try {
      const updated = cricketEngine.startSecondInningsWithTarget(match.id, {
        targetRuns: targetVal,
        chasingTeamSide: targetJumpChasingSide,
        firstInningsWickets: wktsVal,
        firstInningsOvers: targetJumpOvers.trim() || `${match.totalOvers}.0`,
      });
      if (updated) {
        setMatch({ ...updated });
        syncMatchInBackground(updated.id);
      }
      setIsTargetJumpModalOpen(false);
      setIsScoringMinimized(false);
      setInn2StrikerId('');
      setInn2NonStrikerId('');
      setInn2BowlerId('');
      setInn2StrikerName('');
      setInn2NonStrikerName('');
      setInn2BowlerName('');
      setIsInningsBreakModalOpen(true);
      setAlertMsg({ type: 'success', text: `Target ${targetVal} set! Enter the 2nd innings openers to start scoring.` });
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Failed to set 2nd innings target.' });
    }
  };

  // Remaining batsmen list (not yet batted in this innings — only from players added in this match)
  const battedIds = currentInnings.batsmen.map((b) => b.playerId);
  const battingMatchPlayerIds = Array.from(
    new Set([...(battingSquad?.playingXI || []), ...(battingSquad?.squadPlayerIds || [])])
  );
  const bowlingMatchPlayerIds = Array.from(
    new Set([...(bowlingSquad?.playingXI || []), ...(bowlingSquad?.squadPlayerIds || [])])
  );
  const remainingBatsmenIds = battingMatchPlayerIds.filter((id) => !battedIds.includes(id));

  // Manual Strike Rotation Handler with visual notice
  const handleManualSwapStrike = () => {
    if (!match) return;
    try {
      cricketEngine.swapStriker(match.id);
      const updated = cricketEngine.getMatch(match.id);
      if (updated) setMatch({ ...updated });
      syncMatchInBackground(match.id);
      const updatedInnings = updated?.currentInningsNumber === 1 ? updated?.innings1 : updated?.innings2;
      const newStriker = updatedInnings?.batsmen.find((b) => b.playerId === updatedInnings.currentStrikerId);
      setStrikeSwapNotice(`Strike rotated: ${newStriker?.name || 'Batsman'} is now on strike`);
      setTimeout(() => setStrikeSwapNotice(null), 3500);
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Failed to rotate strike' });
    }
  };

  // Undo Last Ball
  const handleUndoLastBall = () => {
    if (!match) return;
    const ok = cricketEngine.undoLastBall(match.id);
    if (ok) {
      const fresh = cricketEngine.getMatch(match.id);
      if (fresh) setMatch({ ...fresh });
      syncMatchInBackground(match.id, { isUndo: true });
      setAlertMsg({ type: 'success', text: 'Last delivery undone successfully. Strike & figures restored.' });
      setTimeout(() => setAlertMsg(null), 3000);
    } else {
      setAlertMsg({ type: 'error', text: 'No deliveries to undo in this innings.' });
    }
  };

  // Confirm Retire
  const handleConfirmRetire = () => {
    if (!retirePlayerId) {
      setAlertMsg({ type: 'error', text: 'Please select which player is retiring.' });
      return;
    }

    const typedRetireBatter = normalizeManualPlayerName(retireNewBatsmanNameInput);
    let finalNewBatsmanId = retireNewBatsmanId;
    let finalNewBatsmanName = retireNewBatsmanId ? getPlayerName(retireNewBatsmanId) : '';

    if (typedRetireBatter) {
      const alreadyAtCrease = currentInnings.batsmen.some(
        (b) => !b.isOut && b.name.trim().toLowerCase() === typedRetireBatter.toLowerCase()
      );
      if (alreadyAtCrease) {
        setAlertMsg({ type: 'error', text: `${typedRetireBatter} is already batting at the crease.` });
        return;
      }
      const added = cricketEngine.addManualPlayerToMatch(match.id, 'batting', typedRetireBatter, 'Batter');
      finalNewBatsmanId = added.playerId;
      finalNewBatsmanName = added.name;
    }

    if (!finalNewBatsmanId && currentInnings.wickets + 1 < match.rules.playingXISize - 1) {
      setAlertMsg({ type: 'error', text: 'Please enter or select incoming batsman.' });
      return;
    }
    try {
      const retiringPlayer = currentInnings.batsmen.find((b) => b.playerId === retirePlayerId);
      const updated = cricketEngine.recordBall(match.id, {
        batterRuns: 0,
        isWicket: true,
        wicketDetails: {
          type: retireReason,
          outPlayerId: retirePlayerId,
          outPlayerName: retiringPlayer?.name || 'Batsman',
        },
        newBatsmanId: finalNewBatsmanId || undefined,
        newBatsmanName: finalNewBatsmanName || undefined,
      });
      if (updated) setMatch({ ...updated });
      syncMatchInBackground(match.id);
      setIsRetireModalOpen(false);
      setRetirePlayerId('');
      setRetireNewBatsmanId('');
      setRetireNewBatsmanNameInput('');
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Failed to record batsman retirement' });
    }
  };

  // Penalty Runs
  const handleAwardPenalty = (runs: number = 5) => {
    try {
      const updated = cricketEngine.recordBall(match.id, {
        batterRuns: 0,
        extraType: 'penalty',
        extraRuns: runs,
        customCommentary: `PENALTY! ${runs} penalty runs awarded by the umpire.`,
      });
      if (updated) setMatch({ ...updated });
      syncMatchInBackground(match.id);
      setIsMoreOptionsOpen(false);
      setAlertMsg({ type: 'success', text: `${runs} penalty runs awarded successfully.` });
      setTimeout(() => setAlertMsg(null), 3000);
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Failed to record penalty runs' });
    }
  };

  // Team abbreviation helper
  const getTeamAbbr = (name?: string): string => {
    if (!name) return 'TM';
    const clean = name.trim();
    const words = clean.split(/\s+/);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  };

  const [isScoringMinimized, setIsScoringMinimized] = useState(false);

  const isLiveScoringConsoleActive =
    !isPublicView && match.status === 'Live' && !currentInnings.isCompleted && !isScoringMinimized;

  // Coordinate immersive scoring mode with root shell
  useEffect(() => {
    onScoringModeChange?.(Boolean(isLiveScoringConsoleActive));
    return () => {
      onScoringModeChange?.(false);
    };
  }, [isLiveScoringConsoleActive, onScoringModeChange]);

  return (
    <div data-theme-lock="dark" className="w-full">
      {isLiveScoringConsoleActive ? (
        <ProScoringConsole
          match={match}
          currentInnings={currentInnings}
          striker={striker}
          nonStriker={nonStriker}
          currentBowler={currentBowler}
          crr={crr}
          rrr={rrr}
          runsNeeded={runsNeeded}
          ballsRemaining={ballsRemaining}
          onScoreBall={handleScoreBall}
          onUndoLastBall={handleUndoLastBall}
          onManualSwapStrike={handleManualSwapStrike}
          onOpenWicketModal={() => {
            setSelectedOutPlayerId(striker?.playerId || '');
            setWicketType('Caught');
            setSelectedFielderId('');
            setFielderNameInput('');
            setSelectedNewBatsmanId('');
            setNewBatsmanNameInput('');
            setIsWicketModalOpen(true);
          }}
          onOpenPartnershipModal={() => setIsPartnershipModalOpen(true)}
          onOpenExtrasModal={() => setIsExtrasModalOpen(true)}
          onOpenMoreOptions={() => setIsMoreOptionsOpen(true)}
          onOpenChangeBowler={() => {
            setSelectedNextBowlerId('');
            setNextBowlerNameInput('');
            setIsOverChangeModalOpen(true);
          }}
          onOpenRetireModal={() => {
            setRetirePlayerId(striker?.playerId || '');
            setRetireReason('Retired Hurt');
            setRetireNewBatsmanId('');
            setRetireNewBatsmanNameInput('');
            setIsRetireModalOpen(true);
          }}
          onOpenScorecard={() => setIsScorecardModalOpen(true)}
          onOpenCommentary={() => setIsCommentaryModalOpen(true)}
          onOpenInfo={() => setIsInfoModalOpen(true)}
          onOpenAddPlayerModal={() => {
            setManualPlayerNameInput('');
            setAddPlayerFeedback(null);
            setIsAddPlayerModalOpen(true);
          }}
          onAwardPenalty={handleAwardPenalty}
          onManualRefresh={handleManualRefresh}
          isRefreshing={isRefreshing}
          onBackToDashboard={onBackToDashboard}
          onMinimizeScoring={() => setIsScoringMinimized(true)}
          onShareMatch={() => setIsShareModalOpen(true)}
          activeScorersCount={activeScorersCount}
          isCoScorerMode={isCoScorerMode}
          alertMsg={alertMsg}
          onDismissAlert={() => setAlertMsg(null)}
          strikeSwapNotice={strikeSwapNotice}
          onDismissStrikeSwapNotice={() => setStrikeSwapNotice(null)}
        />
      ) : (
        <div className="space-y-6 text-white max-w-5xl mx-auto">
          {/* Active Live Scoring Resume Banner if scorer minimized console */}
          {!isPublicView && match.status === 'Live' && !currentInnings.isCompleted && (
            <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 border border-emerald-500/40 rounded-2xl p-3 sm:p-3.5 flex items-center justify-between shadow-xl">
              <div className="flex items-center gap-3">
                <span className="relative flex h-3 w-3 flex-shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </span>
                <div className="truncate">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-emerald-300 uppercase tracking-wider">Live Scoring Active</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/30 text-emerald-200 font-mono">
                      {currentInnings.totalRuns}/{currentInnings.wickets} ({currentInnings.oversBowled} ov)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">Console minimized. Tap to return to full-screen immersive scoring.</p>
                </div>
              </div>
              <button
                onClick={() => setIsScoringMinimized(false)}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-black text-xs shadow-lg transition flex items-center gap-1.5 flex-shrink-0"
              >
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                <span>Resume Scoring</span>
              </button>
            </div>
          )}

          {/* Top Protocol Header */}
      <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2 flex-wrap">
          {onBackToDashboard && (
            <Back3DButton onClick={onBackToDashboard} label="Back" />
          )}
          <span className="text-xs font-bold uppercase tracking-wider text-rose-400">
            {match.status}
          </span>
          <span className="text-xs text-slate-400 font-medium">
            {match.competitionName || match.tournamentName || 'Match'} · #{match.matchNumber}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* If Fixture, show Start Setup button in header */}
          {!isPublicView && (match.status === 'Fixture' || !match.toss) && (
            <button
              onClick={() => setIsWorkflowModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Setup Match (Toss & XI)</span>
            </button>
          )}

          {/* Direct 2nd Innings Target button for matches still in 1st innings */}
          {!isPublicView && match.currentInningsNumber === 1 && match.status !== 'Completed' && (
            <button
              onClick={openTargetJumpModal}
              className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold border border-amber-400/40 flex items-center gap-1.5 transition"
              title="Skip 1st innings scoring and enter target directly"
            >
              <Target className="w-3.5 h-3.5" />
              <span>2nd Inn Target</span>
            </button>
          )}

          {/* Manual Refresh Button */}
          <button
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className={`px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 flex items-center gap-1.5 transition active:scale-95 ${
              isRefreshing ? 'opacity-80 border-sky-500 bg-sky-950/40 text-sky-300' : ''
            }`}
            title="Refresh Live Score"
          >
            <RotateCw className={`w-3.5 h-3.5 text-sky-400 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>

          {/* Share Match Button */}
          <button
            onClick={() => setIsShareModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 flex items-center gap-1.5 transition"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>

          {/* Live Broadcast / Stream Overlay Button */}
          <button
            onClick={() => setIsBroadcastOverlayModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-950/70 hover:bg-indigo-900/80 text-indigo-200 text-xs font-bold border border-indigo-500/40 flex items-center gap-1.5 transition"
            title="Live Broadcast & Stream Overlay Settings"
          >
            <Tv className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Overlay</span>
          </button>
        </div>
      </div>

      {/* Alert Banner */}
      {alertMsg && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-semibold ${
            alertMsg.type === 'error'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{alertMsg.text}</span>
          </div>
          <button onClick={() => setAlertMsg(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* MATCHUP HEADER BAR (Team Monograms, Quick Switchers, Live Beacon) */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-slate-800 dark:text-slate-200">
        {/* Teams Matchup Header */}
        <div className="flex items-center gap-3">
          {/* Team 1 Monogram Badge & Name */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center shadow-sm flex-shrink-0">
              {getTeamAbbr(match.teamA?.teamName || (match as any).team1Name)}
            </div>
            <span className="font-bold text-sm text-slate-900 dark:text-white truncate max-w-[120px] sm:max-w-[180px]">
              {match.teamA?.teamName || (match as any).team1Name || 'Team 1'}
            </span>
          </div>

          {/* Stylized VS Monogram */}
          <span className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1">
            vs
          </span>

          {/* Team 2 Name & Monogram Badge */}
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm text-slate-900 dark:text-white truncate max-w-[120px] sm:max-w-[180px]">
              {match.teamB?.teamName || (match as any).team2Name || 'Team 2'}
            </span>
            <div className="w-8 h-8 rounded-full bg-amber-600 text-white font-black text-xs flex items-center justify-center shadow-sm flex-shrink-0">
              {getTeamAbbr(match.teamB?.teamName || (match as any).team2Name)}
            </div>
          </div>
        </div>

        {/* Right side controls: Essential return to Scoring Console */}
        <div className="flex items-center gap-2">
          {!isPublicView && match.status === 'Live' && !currentInnings.isCompleted && (
            <button
              onClick={() => {
                setActiveTab('live_feed');
                setIsScoringMinimized(false);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md transition"
              title="Return to Scoring Console"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Scoring Pad</span>
            </button>
          )}
        </div>
      </div>

      {/* MAIN SCOREBOARD HERO CARD */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#0c142b] via-[#111e42] to-[#0a0f24] border border-slate-800 shadow-2xl space-y-4 text-white relative overflow-hidden">
        {/* Subtle geometric gold/cyan accent */}
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-amber-500/40 via-sky-500/40 to-transparent" />

        {/* Team & Current Innings Subtitle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              {currentInnings.battingTeamName}, {match.currentInningsNumber === 1 ? '1ST' : '2ND'} INNING
            </span>
            <div className="flex items-center gap-3 mt-1">
              <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tight font-mono">
                {currentInnings.totalRuns}
                <span className="text-3xl text-slate-400 font-normal"> / {currentInnings.wickets}</span>
              </h2>
              <span className="px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-slate-300 text-sm font-bold font-mono">
                ({currentInnings.oversBowled})
              </span>
            </div>
          </div>

          {/* Run Rates & Target Info */}
          <div className="flex items-center gap-4 bg-slate-950/70 p-3 rounded-2xl border border-slate-800">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">CRR</p>
              <p className="text-base sm:text-lg font-black text-white font-mono">{crr}</p>
            </div>
            {currentInnings.target && (
              <>
                <div className="h-7 w-px bg-slate-800" />
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">REQ</p>
                  <p className="text-base sm:text-lg font-black text-amber-400 font-mono">{rrr}</p>
                </div>
                <div className="h-7 w-px bg-slate-800" />
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">Need</p>
                  <p className="text-base sm:text-lg font-black text-emerald-400 font-mono">
                    {runsNeeded > 0 ? runsNeeded : 0} <span className="text-[10px] text-slate-400 font-normal">({ballsRemaining}b)</span>
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Match Situation Status Note */}
        {match.statusNote && (
          <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center justify-between text-xs text-slate-300">
            <span className="text-emerald-400 font-semibold">{match.statusNote}</span>
            {match.toss && (
              <span className="text-slate-400">Toss: {match.toss.winnerTeamName} elected to {match.toss.decision.toLowerCase()}</span>
            )}
          </div>
        )}

        {/* Live Score Strip Sponsor Placement */}
        <SponsorAdSlot
          placement="live_score"
          variant="compact_strip"
          tournamentId={match.tournamentId}
          matchId={match.id}
        />
      </div>

      {/* RECENT BALLS DELIVERY TIMELINE (Positioned directly above the Batsmen card) */}
      <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
          <span>This Over Deliveries</span>
          <span className="text-[11px] font-mono text-slate-400">
            Over {currentInnings.oversBowled}
          </span>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-1 px-1">
          {currentInnings.balls.length === 0 ? (
            <span className="text-xs text-slate-400 italic py-1">Innings starting... First ball ready to be bowled.</span>
          ) : (
            cricketEngine.getThisOverDeliveriesFromInnings(match, currentInnings).map((b) => {
              const formatted = formatDeliveryBadge(b, {
                widePenalty: match.rules?.wideRuns || 1,
                noBallPenalty: match.rules?.noBallRuns || 1,
              });

              let subLabel: string | null = null;
              let circleColorClass = 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-2 border-slate-300 dark:border-slate-600';

              if (formatted.kind === 'wicket') {
                subLabel = 'OUT';
                circleColorClass = 'bg-rose-500 text-white border-2 border-rose-600';
              } else if (formatted.kind === 'four') {
                subLabel = '4s';
                circleColorClass = 'bg-[#0284c7] text-white border-2 border-[#0369a1]';
              } else if (formatted.kind === 'six') {
                subLabel = '6s';
                circleColorClass = 'bg-[#ea580c] text-white border-2 border-[#c2410c]';
              } else if (formatted.kind === 'wide') {
                subLabel = formatted.isBoundary ? 'WD 4s' : `${formatted.runsCount}r`;
                circleColorClass = 'bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border-2 border-sky-400';
              } else if (formatted.kind === 'noball') {
                subLabel = `${formatted.runsCount}r`;
                circleColorClass = 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border-2 border-indigo-400';
              } else if (formatted.kind === 'bye') {
                subLabel = formatted.isBoundary ? 'BYE 4s' : 'BYE';
                circleColorClass = 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-2 border-amber-400';
              } else if (formatted.kind === 'legbye') {
                subLabel = formatted.isBoundary ? 'LB 4s' : 'LBYE';
                circleColorClass = 'bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border-2 border-teal-400';
              } else if (formatted.kind === 'penalty') {
                subLabel = 'PEN';
                circleColorClass = 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-2 border-rose-400';
              } else if (formatted.kind === 'dot') {
                circleColorClass = 'bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-300 dark:border-slate-700';
              }

              return (
                <div key={b.id} title={formatted.tooltip} className="flex flex-col items-center flex-shrink-0 gap-1">
                  <div className={`min-w-[2.25rem] h-9 px-2 rounded-full flex items-center justify-center font-black font-mono text-xs sm:text-sm shadow-sm whitespace-nowrap ${circleColorClass}`}>
                    {formatted.label === '•' ? '0' : formatted.label}
                  </div>
                  {subLabel ? (
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-tighter whitespace-nowrap">
                      {subLabel}
                    </span>
                  ) : (
                    <span className="h-3" />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* BATSMAN HUD TABLE */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-2 px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          <div className="col-span-6">BATSMAN</div>
          <div className="col-span-1 text-right">R</div>
          <div className="col-span-1 text-right">B</div>
          <div className="col-span-1 text-right text-sky-600 dark:text-sky-400">4s</div>
          <div className="col-span-1 text-right text-amber-600 dark:text-amber-400">6s</div>
          <div className="col-span-2 text-right">SR</div>
        </div>

        {/* Striker Row with Orange Vertical Accent Bar */}
        {striker && (
          <div className="grid grid-cols-12 gap-2 px-4 py-3 items-center border-l-4 border-amber-500 bg-amber-50/40 dark:bg-amber-500/5 border-b border-slate-100 dark:border-slate-800/60 transition-colors">
            <div className="col-span-6 flex items-center gap-1.5 font-bold text-slate-900 dark:text-white truncate">
              <span>{striker.name}</span>
              <span className="text-amber-500 font-black text-base leading-none">*</span>
            </div>
            <div className="col-span-1 text-right font-black text-base text-slate-900 dark:text-white font-mono">{striker.runs}</div>
            <div className="col-span-1 text-right font-medium text-xs text-slate-600 dark:text-slate-400 font-mono">{striker.balls}</div>
            <div className="col-span-1 text-right font-bold text-xs text-sky-600 dark:text-sky-400 font-mono">{striker.fours}</div>
            <div className="col-span-1 text-right font-bold text-xs text-amber-600 dark:text-amber-400 font-mono">{striker.sixes ?? 0}</div>
            <div className="col-span-2 text-right font-semibold text-xs text-slate-700 dark:text-slate-300 font-mono">{(striker.strikeRate ?? 0).toFixed(1)}</div>
          </div>
        )}

        {/* Non-Striker Row */}
        {nonStriker && (
          <div className="grid grid-cols-12 gap-2 px-4 py-3 items-center border-l-4 border-transparent transition-colors">
            <div className="col-span-6 flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300 truncate">
              <span>{nonStriker.name}</span>
            </div>
            <div className="col-span-1 text-right font-black text-base text-slate-900 dark:text-white font-mono">{nonStriker.runs ?? 0}</div>
            <div className="col-span-1 text-right font-medium text-xs text-slate-600 dark:text-slate-400 font-mono">{nonStriker.balls ?? 0}</div>
            <div className="col-span-1 text-right font-bold text-xs text-sky-600 dark:text-sky-400 font-mono">{nonStriker.fours ?? 0}</div>
            <div className="col-span-1 text-right font-bold text-xs text-amber-600 dark:text-amber-400 font-mono">{nonStriker.sixes ?? 0}</div>
            <div className="col-span-2 text-right font-semibold text-xs text-slate-700 dark:text-slate-300 font-mono">{(nonStriker.strikeRate ?? 0).toFixed(1)}</div>
          </div>
        )}
      </div>

      {/* BOWLER HUD TABLE */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-2 px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          <div className="col-span-6">BOWLER</div>
          <div className="col-span-1 text-right">O</div>
          <div className="col-span-1 text-right">M</div>
          <div className="col-span-1 text-right">R</div>
          <div className="col-span-1 text-right text-rose-500">W</div>
          <div className="col-span-2 text-right">ER</div>
        </div>

        {/* Active Bowler Row with Orange Accent Bar */}
        {currentBowler ? (
          <div className="grid grid-cols-12 gap-2 px-4 py-3 items-center border-l-4 border-amber-500 bg-amber-50/40 dark:bg-amber-500/5">
            <div className="col-span-6 flex items-center gap-2 font-bold text-slate-900 dark:text-white truncate">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{currentBowler.name}</span>
            </div>
            <div className="col-span-1 text-right font-bold text-xs text-slate-900 dark:text-white font-mono">{currentBowler.overs || '0.0'}</div>
            <div className="col-span-1 text-right font-medium text-xs text-slate-600 dark:text-slate-400 font-mono">{currentBowler.maidens ?? 0}</div>
            <div className="col-span-1 text-right font-medium text-xs text-slate-800 dark:text-slate-200 font-mono">{currentBowler.runs ?? 0}</div>
            <div className="col-span-1 text-right font-black text-sm text-rose-500 font-mono">{currentBowler.wickets ?? 0}</div>
            <div className="col-span-2 text-right font-semibold text-xs text-slate-700 dark:text-slate-300 font-mono">{(currentBowler.economy ?? 0).toFixed(2)}</div>
          </div>
        ) : (
          <div className="px-4 py-3 text-xs text-slate-400 italic">No bowler currently designated for this over.</div>
        )}
      </div>

      {/* Floating Strike Swap Notice Pill */}
      {strikeSwapNotice && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center justify-between shadow-md transition-all">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-amber-400" />
            <span>{strikeSwapNotice}</span>
          </div>
          <button onClick={() => setStrikeSwapNotice(null)} className="text-amber-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* FIXTURE SETUP REQUIRED BANNER */}
      {!isPublicView && (match.status === 'Fixture' || !match.toss) && (
        <div className="p-6 rounded-3xl bg-emerald-950/40 border border-emerald-500/40 text-center space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
            <Play className="w-6 h-6 fill-current" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white">Match Protocol Ready</h3>
            <p className="text-xs text-slate-300 max-w-md mx-auto mt-1">
              Confirm official Playing XI lineups, record coin toss, and designate opening batsmen & bowler to begin live ball-by-ball scoring.
            </p>
          </div>
          <button
            onClick={() => setIsWorkflowModalOpen(true)}
            className="px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm inline-flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all transform hover:scale-105"
          >
            <Play className="w-4 h-4 fill-current" />
            Start Match Protocol (XI, Toss & Openers)
          </button>
        </div>
      )}

      {/* SCORING KEYPAD CONSOLE (Upgraded to match screenshot) */}
      {!isPublicView && !currentInnings.isCompleted && match.status === 'Live' && (
        <div className="bg-slate-100 dark:bg-slate-900/90 p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-3">
          {/* ROW 1: Extras & Wicket Bar (5 buttons) */}
          <div className="grid grid-cols-5 gap-2">
            <button
              onClick={() => setActiveExtraType(activeExtraType === 'wide' ? null : 'wide')}
              className={`py-3 px-1 rounded-2xl border text-xs sm:text-sm font-bold transition flex items-center justify-center shadow-sm ${
                activeExtraType === 'wide'
                  ? 'bg-sky-500 text-white border-sky-400 ring-2 ring-sky-400/50'
                  : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750'
              }`}
            >
              Wide
            </button>
            <button
              onClick={() => setActiveExtraType(activeExtraType === 'noball' ? null : 'noball')}
              className={`py-3 px-1 rounded-2xl border text-xs sm:text-sm font-bold transition flex items-center justify-center shadow-sm ${
                activeExtraType === 'noball'
                  ? 'bg-indigo-500 text-white border-indigo-400 ring-2 ring-indigo-400/50'
                  : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750'
              }`}
            >
              No ball
            </button>
            <button
              onClick={() => setActiveExtraType(activeExtraType === 'bye' ? null : 'bye')}
              className={`py-3 px-1 rounded-2xl border text-xs sm:text-sm font-bold transition flex items-center justify-center shadow-sm ${
                activeExtraType === 'bye'
                  ? 'bg-amber-500 text-slate-950 border-amber-400 ring-2 ring-amber-400/50'
                  : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750'
              }`}
            >
              Byes
            </button>
            <button
              onClick={() => setActiveExtraType(activeExtraType === 'legbye' ? null : 'legbye')}
              className={`py-3 px-1 rounded-2xl border text-xs sm:text-sm font-bold transition flex items-center justify-center shadow-sm ${
                activeExtraType === 'legbye'
                  ? 'bg-teal-500 text-white border-teal-400 ring-2 ring-teal-400/50'
                  : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750'
              }`}
            >
              Leg byes
            </button>
            <button
              onClick={() => {
                setSelectedOutPlayerId(striker?.playerId || '');
                setWicketType('Caught');
                setSelectedFielderId('');
                setFielderNameInput('');
                setSelectedNewBatsmanId('');
                setNewBatsmanNameInput('');
                setIsWicketModalOpen(true);
              }}
              className="py-3 px-1 rounded-2xl bg-white dark:bg-slate-800 border-2 border-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 dark:text-rose-400 font-black text-xs sm:text-sm shadow-sm transition active:scale-95"
            >
              Wicket
            </button>
          </div>

          {/* ACTIVE EXTRAS EXPANDABLE DRAWER */}
          {activeExtraType && (
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-md space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                  {activeExtraType === 'wide' && 'Wide Delivery Options (Strike Rotates if Ran)'}
                  {activeExtraType === 'noball' && 'No Ball Options (+1 Extra Run + Runs off the Bat)'}
                  {activeExtraType === 'bye' && 'Byes Options (Legal Delivery • Runs Conceded)'}
                  {activeExtraType === 'legbye' && 'Leg Byes Options (Legal Delivery • Off the Pads)'}
                </span>
                <button
                  onClick={() => setActiveExtraType(null)}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white font-bold"
                >
                  ✕ Close
                </button>
              </div>

              {/* Wide Options */}
              {activeExtraType === 'wide' && (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {[
                    { total: 1, badge: 'WD', label: '1 Wide', desc: '0 ran • Strike stays' },
                    { total: 2, badge: 'WD+1', label: '2 Wides', desc: '1 ran • Strike swaps' },
                    { total: 3, badge: 'WD+2', label: '3 Wides', desc: '2 ran • Strike stays' },
                    { total: 4, badge: 'WD+3', label: '4 Wides', desc: '3 ran • Strike swaps' },
                    { total: 5, badge: 'WD+4', label: '5 Wides', desc: '4 boundary • Stays', isBoundary: true },
                    { total: 6, badge: 'WD+5', label: '6 Wides', desc: '5 ran • Strike swaps' },
                  ].map((opt) => (
                    <button
                      key={opt.total}
                      onClick={() => {
                        handleScoreBall(0, 'wide', opt.total, opt.isBoundary ? { isBoundary: true } : undefined);
                        setActiveExtraType(null);
                      }}
                      className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-800 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-left transition active:scale-95 flex flex-col justify-between"
                    >
                      <span className="font-black text-sm text-sky-700 dark:text-sky-300 font-mono">{opt.badge}</span>
                      <span className="text-[10px] font-bold text-sky-700/90 dark:text-sky-300/90 mt-0.5">{opt.label}</span>
                      <span className="text-[10px] text-sky-600/80 dark:text-sky-400/80 mt-0.5">{opt.desc}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* No Ball Options */}
              {activeExtraType === 'noball' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                    {[
                      { runs: 0, label: 'NB', desc: '1 NB • Strike stays' },
                      { runs: 1, label: 'NB+1', desc: '2 runs • Strike swaps' },
                      { runs: 2, label: 'NB+2', desc: '3 runs • Strike stays' },
                      { runs: 3, label: 'NB+3', desc: '4 runs • Strike swaps' },
                      { runs: 4, label: 'NB+4', desc: 'FOUR! • Strike stays' },
                      { runs: 5, label: 'NB+5', desc: '6 runs • Strike swaps' },
                      { runs: 6, label: 'NB+6', desc: 'SIX! • Strike stays' },
                    ].map((opt) => (
                      <button
                        key={opt.runs}
                        onClick={() => {
                          handleScoreBall(opt.runs, 'noball', 1);
                          setActiveExtraType(null);
                        }}
                        className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-300 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-left transition active:scale-95 flex flex-col justify-between"
                      >
                        <span className="font-black text-sm text-indigo-700 dark:text-indigo-300 font-mono">{opt.label}</span>
                        <span className="text-[10px] text-indigo-600/80 dark:text-indigo-400/80 mt-1">{opt.desc}</span>
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    {[
                      { label: 'NB+1B', byeRuns: 1, desc: '2 total' },
                      { label: 'NB+2B', byeRuns: 2, desc: '3 total' },
                      { label: 'NB+4B', byeRuns: 4, desc: '5 total', isBoundary: true },
                      { label: 'NB+1LB', legByeRuns: 1, desc: '2 total' },
                      { label: 'NB+2LB', legByeRuns: 2, desc: '3 total' },
                      { label: 'NB+4LB', legByeRuns: 4, desc: '5 total', isBoundary: true },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        onClick={() => {
                          handleScoreBall(0, 'noball', 1, {
                            byeRuns: opt.byeRuns,
                            legByeRuns: opt.legByeRuns,
                            isBoundary: opt.isBoundary,
                          });
                          setActiveExtraType(null);
                        }}
                        className="p-2 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/70 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-left transition active:scale-95"
                      >
                        <span className="font-black text-xs text-indigo-700 dark:text-indigo-200 font-mono block">{opt.label}</span>
                        <span className="text-[10px] text-indigo-600/80 dark:text-indigo-400/80">{opt.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Byes Options */}
              {activeExtraType === 'bye' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                  {[
                    { runs: 1, badge: '1B', label: '1 Bye', desc: 'Strike swaps' },
                    { runs: 2, badge: '2B', label: '2 Byes', desc: 'Strike stays' },
                    { runs: 3, badge: '3B', label: '3 Byes', desc: 'Strike swaps' },
                    { runs: 4, badge: '4B', label: '4 Byes', desc: 'Boundary • Stays', isBoundary: true },
                    { runs: 5, badge: '5B', label: '5 Byes', desc: 'Strike swaps' },
                    { runs: 6, badge: '6B', label: '6 Byes', desc: 'Strike stays' },
                  ].map((opt) => (
                    <button
                      key={opt.runs}
                      onClick={() => {
                        handleScoreBall(0, 'bye', opt.runs, opt.isBoundary ? { isBoundary: true } : undefined);
                        setActiveExtraType(null);
                      }}
                      className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-left transition active:scale-95 flex flex-col justify-between"
                    >
                      <span className="font-black text-sm text-amber-800 dark:text-amber-300 font-mono">{opt.badge}</span>
                      <span className="text-[10px] font-bold text-amber-700/90 dark:text-amber-300/90 mt-0.5">{opt.label}</span>
                      <span className="text-[10px] text-amber-700/80 dark:text-amber-400/80 mt-0.5">{opt.desc}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Leg Byes Options */}
              {activeExtraType === 'legbye' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                  {[
                    { runs: 1, badge: '1LB', label: '1 Leg Bye', desc: 'Strike swaps' },
                    { runs: 2, badge: '2LB', label: '2 Leg Byes', desc: 'Strike stays' },
                    { runs: 3, badge: '3LB', label: '3 Leg Byes', desc: 'Strike swaps' },
                    { runs: 4, badge: '4LB', label: '4 Leg Byes', desc: 'Boundary • Stays', isBoundary: true },
                    { runs: 5, badge: '5LB', label: '5 Leg Byes', desc: 'Strike swaps' },
                    { runs: 6, badge: '6LB', label: '6 Leg Byes', desc: 'Strike stays' },
                  ].map((opt) => (
                    <button
                      key={opt.runs}
                      onClick={() => {
                        handleScoreBall(0, 'legbye', opt.runs, opt.isBoundary ? { isBoundary: true } : undefined);
                        setActiveExtraType(null);
                      }}
                      className="p-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-300 dark:border-teal-800 hover:bg-teal-100 dark:hover:bg-teal-900/60 text-left transition active:scale-95 flex flex-col justify-between"
                    >
                      <span className="font-black text-sm text-teal-800 dark:text-teal-300 font-mono">{opt.badge}</span>
                      <span className="text-[10px] font-bold text-teal-700/90 dark:text-teal-300/90 mt-0.5">{opt.label}</span>
                      <span className="text-[10px] text-teal-700/80 dark:text-teal-400/80 mt-0.5">{opt.desc}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ROW 2: Keypad Numbers 0, 1, 2, 3 (4 large buttons) */}
          <div className="grid grid-cols-4 gap-2.5">
            {[0, 1, 2, 3].map((run) => (
              <button
                key={run}
                onClick={() => handleScoreBall(run)}
                className="py-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-900 dark:text-white font-black text-2xl shadow-sm transition-all active:scale-95 flex items-center justify-center"
              >
                {run}
              </button>
            ))}
          </div>

          {/* ROW 3: Boundaries 4, 5, 6, and More Options (4 large buttons) */}
          <div className="grid grid-cols-4 gap-2.5">
            {/* Run 4: Vibrant Electric Blue */}
            <button
              onClick={() => handleScoreBall(4)}
              className="py-4 rounded-2xl bg-[#0284c7] hover:bg-[#0369a1] text-white font-black text-2xl shadow-md transition-all active:scale-95 flex items-center justify-center"
            >
              4
            </button>
            {/* Run 5 */}
            <button
              onClick={() => handleScoreBall(5)}
              className="py-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-900 dark:text-white font-black text-2xl shadow-sm transition-all active:scale-95 flex items-center justify-center"
            >
              5
            </button>
            {/* Run 6: Vibrant Deep Orange */}
            <button
              onClick={() => handleScoreBall(6)}
              className="py-4 rounded-2xl bg-[#ea580c] hover:bg-[#c2410c] text-white font-black text-2xl shadow-md transition-all active:scale-95 flex items-center justify-center"
            >
              6
            </button>
            {/* More Options (...) */}
            <button
              onClick={() => setIsMoreOptionsOpen(true)}
              className="py-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 font-black text-2xl shadow-sm transition-all active:scale-95 flex items-center justify-center"
              title="More scoring options & custom runs"
            >
              •••
            </button>
          </div>

          {/* ROW 4: Action & Management Bar (5 buttons) */}
          <div className="grid grid-cols-5 gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
            {/* Undo */}
            <button
              onClick={handleUndoLastBall}
              className="py-2.5 px-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center justify-center gap-1 transition active:scale-95"
              title="Undo last recorded delivery"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-500" />
              <span>Undo</span>
            </button>

            {/* Swap Strike */}
            <button
              onClick={handleManualSwapStrike}
              className="py-2.5 px-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center justify-center gap-1 transition active:scale-95"
              title="Manually swap striker and non-striker"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-sky-500" />
              <span>Swap</span>
            </button>

            {/* Partnership Details */}
            <button
              onClick={() => setIsPartnershipModalOpen(true)}
              className="py-2.5 px-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center justify-center gap-1 transition active:scale-95"
              title="View current partnership statistics"
            >
              <span>Partnership</span>
            </button>

            {/* Extras Summary */}
            <button
              onClick={() => setIsExtrasModalOpen(true)}
              className="py-2.5 px-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center justify-center gap-1 transition active:scale-95"
              title="View extras conceded breakdown"
            >
              <span>Extras</span>
            </button>

            {/* Retire */}
            <button
              onClick={() => {
                setRetirePlayerId(striker?.playerId || '');
                setRetireReason('Retired Hurt');
                setRetireNewBatsmanId('');
                setRetireNewBatsmanNameInput('');
                setIsRetireModalOpen(true);
              }}
              className="py-2.5 px-1 rounded-xl bg-white dark:bg-slate-800 border border-rose-300 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center justify-center gap-1 transition active:scale-95"
              title="Retire batsman (Retired Hurt or Retired Out)"
            >
              <span>Retire</span>
            </button>
          </div>
        </div>
      )}

      {/* PARTNERSHIP MODAL */}
      {isPartnershipModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-3xl p-6 text-slate-900 dark:text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-sky-500" />
                <h3 className="text-base font-black">Partnership Analysis</h3>
              </div>
              <button onClick={() => setIsPartnershipModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Active Partnership Card */}
            {(() => {
              const activePartnership = currentInnings.partnerships.find((p) => p.isCurrent) || {
                batter1Name: striker?.name || 'Striker',
                batter2Name: nonStriker?.name || 'Non-Striker',
                runs: 0,
                balls: 0,
                overs: '0.0',
              };
              const pRuns = activePartnership.runs;
              const pBalls = activePartnership.balls;
              const pSr = pBalls > 0 ? ((pRuns / pBalls) * 100).toFixed(1) : '0.0';

              return (
                <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-sky-800 dark:text-sky-300 uppercase tracking-wider">Current Partnership</span>
                    <span className="text-xs font-bold text-sky-600 dark:text-sky-400">SR: {pSr}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-black text-sky-900 dark:text-white font-mono">{pRuns}</span>
                    <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">runs in {pBalls} balls</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-sky-200 dark:border-sky-800/60 text-xs">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">{striker?.name || activePartnership.batter1Name}</span>
                      <span className="font-bold text-slate-800 dark:text-white">{striker?.runs || 0} ({striker?.balls || 0}b)</span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-500 dark:text-slate-400 block">{nonStriker?.name || activePartnership.batter2Name}</span>
                      <span className="font-bold text-slate-800 dark:text-white">{nonStriker?.runs || 0} ({nonStriker?.balls || 0}b)</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Previous Partnerships List */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Innings Partnerships</h4>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {currentInnings.partnerships.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No partnerships recorded yet.</p>
                ) : (
                  currentInnings.partnerships.map((p, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-800 dark:text-white">
                          {p.batter1Name} & {p.batter2Name}
                        </span>
                        {p.isCurrent && (
                          <span className="ml-2 px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300 text-[10px] font-bold">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="text-right font-mono font-bold text-slate-800 dark:text-white">
                        {p.runs} <span className="text-slate-400 font-normal font-sans">({p.balls}b)</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setIsPartnershipModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXTRAS BREAKDOWN MODAL */}
      {isExtrasModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-3xl p-6 text-slate-900 dark:text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-amber-500" />
                <h3 className="text-base font-black">Extras Breakdown</h3>
              </div>
              <button onClick={() => setIsExtrasModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Total Extras Card */}
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">Total Extras Conceded</span>
                <p className="text-xs text-amber-700/80 dark:text-amber-400/80 mt-0.5">Bowler and fielding penalties</p>
              </div>
              <span className="text-4xl font-black text-amber-900 dark:text-white font-mono">
                {currentInnings.extras.total}
              </span>
            </div>

            {/* Detailed Extras Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 dark:text-white">Wides (WD)</span>
                  <p className="text-[10px] text-slate-400">Bowler illegal line</p>
                </div>
                <span className="font-mono font-bold text-base text-slate-900 dark:text-white">
                  {currentInnings.extras.wides}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 dark:text-white">No Balls (NB)</span>
                  <p className="text-[10px] text-slate-400">Front foot / height</p>
                </div>
                <span className="font-mono font-bold text-base text-slate-900 dark:text-white">
                  {currentInnings.extras.noBalls}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 dark:text-white">Byes (B)</span>
                  <p className="text-[10px] text-slate-400">Missed by keeper</p>
                </div>
                <span className="font-mono font-bold text-base text-slate-900 dark:text-white">
                  {currentInnings.extras.byes}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 dark:text-white">Leg Byes (LB)</span>
                  <p className="text-[10px] text-slate-400">Off the batsman pads</p>
                </div>
                <span className="font-mono font-bold text-base text-slate-900 dark:text-white">
                  {currentInnings.extras.legByes}
                </span>
              </div>
            </div>

            {currentInnings.extras.penalty > 0 && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-center justify-between text-xs">
                <span className="font-bold text-rose-700 dark:text-rose-400">Penalty Runs Awarded</span>
                <span className="font-mono font-bold text-base text-rose-800 dark:text-rose-300">
                  {currentInnings.extras.penalty}
                </span>
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setIsExtrasModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RETIRE BATSMAN MODAL (Easy Cricket Manual Batter Entry) */}
      {isRetireModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-3xl p-6 text-slate-900 dark:text-white shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-black text-rose-600 dark:text-rose-400">Retire Batsman</h3>
              <button onClick={() => setIsRetireModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-700 dark:text-slate-300 font-bold block mb-1">Select Batter Retiring *</label>
                <select
                  value={retirePlayerId}
                  onChange={(e) => setRetirePlayerId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white"
                >
                  <option value={striker?.playerId}>{striker?.name} (Striker)</option>
                  <option value={nonStriker?.playerId}>{nonStriker?.name} (Non-Striker)</option>
                </select>
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-bold block mb-1">Retirement Type *</label>
                <select
                  value={retireReason}
                  onChange={(e) => setRetireReason(e.target.value as any)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white"
                >
                  <option value="Retired Hurt">Retired Hurt (Eligible to resume innings later)</option>
                  <option value="Retired Out">Retired Out (Counted as dismissal)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-700 dark:text-slate-300 font-bold block">
                  Incoming Batter ({battingSquad?.teamName || 'Batting Team'}) *
                </label>
                <input
                  type="text"
                  value={retireNewBatsmanNameInput}
                  onChange={(e) => {
                    setRetireNewBatsmanNameInput(formatCapitalizedPlayerName(e.target.value));
                    setRetireNewBatsmanId('');
                  }}
                  placeholder="Type incoming batter name (auto-capitalized)"
                  autoCapitalize="words"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                />
                {remainingBatsmenIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {remainingBatsmenIds.map((id) => {
                      const bName = getPlayerName(id);
                      const isPicked =
                        retireNewBatsmanId === id ||
                        retireNewBatsmanNameInput.trim().toLowerCase() === bName.toLowerCase();
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setRetireNewBatsmanId(id);
                            setRetireNewBatsmanNameInput(bName);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                            isPicked
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-emerald-400'
                          }`}
                        >
                          {bName}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setIsRetireModalOpen(false)}
                className="px-4 py-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRetire}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md"
              >
                Confirm Retirement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MORE OPTIONS POPUP MODAL (...) */}
      {isMoreOptionsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-3xl p-6 text-slate-900 dark:text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-black">Additional Match Operations</h3>
              <button onClick={() => setIsMoreOptionsOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Custom Runs Input */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Record Custom Runs (e.g. 5, 7 or Overthrows)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="12"
                  value={customRunCount}
                  onChange={(e) => setCustomRunCount(parseInt(e.target.value) || 0)}
                  className="w-24 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-base font-bold font-mono text-slate-900 dark:text-white text-center"
                />
                <button
                  onClick={() => {
                    handleScoreBall(customRunCount);
                    setIsMoreOptionsOpen(false);
                  }}
                  className="flex-1 py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition"
                >
                  Record {customRunCount} Runs
                </button>
              </div>
            </div>

            {/* Quick Actions Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => {
                  setIsMoreOptionsOpen(false);
                  setSelectedNextBowlerId('');
                  setNextBowlerNameInput('');
                  setIsOverChangeModalOpen(true);
                }}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-left font-bold transition flex items-center gap-2"
              >
                <Users className="w-4 h-4 text-emerald-500" />
                <span>Change Bowler</span>
              </button>

              <button
                onClick={() => {
                  setIsMoreOptionsOpen(false);
                  setIsAddPlayerModalOpen(true);
                }}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-left font-bold transition flex items-center gap-2"
              >
                <UserPlus className="w-4 h-4 text-cyan-500" />
                <span>Add / View Players</span>
              </button>

              <button
                onClick={() => handleAwardPenalty(5)}
                className="col-span-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-left font-bold transition flex items-center gap-2"
              >
                <Shield className="w-4 h-4 text-amber-500" />
                <span>+5 Penalty Runs</span>
              </button>

              {!isPublicView && match.currentInningsNumber === 1 && match.status !== 'Completed' && (
                <button
                  onClick={openTargetJumpModal}
                  className="col-span-2 p-3 rounded-xl bg-amber-500/15 border border-amber-400/40 hover:bg-amber-500/25 text-left font-bold text-amber-700 dark:text-amber-300 transition flex items-center gap-2"
                >
                  <Target className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Start 2nd Innings (Enter Target)</span>
                </button>
              )}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setIsMoreOptionsOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INNINGS BREAK BANNER */}
      {match.status === 'Innings Break' && (
        <div className="p-6 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-center space-y-3">
          <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold uppercase">
            Innings Break
          </span>
          <h3 className="text-xl font-black text-white">
            1st Innings Complete: {match.innings1.battingTeamName} scored {match.innings1.totalRuns}/{match.innings1.wickets}
          </h3>
          <p className="text-sm text-slate-300 max-w-md mx-auto">
            Target for {match.innings1.bowlingTeamName} is{' '}
            <strong className="text-emerald-400 text-lg font-mono">
              {match.innings2?.target || match.innings1.totalRuns + 1}
            </strong>{' '}
            runs in {match.totalOvers} overs.
            {match.innings1.manualTargetOnly && (
              <span className="block text-xs text-amber-300/90 mt-1">
                Target entered manually (1st innings was not scored ball-by-ball).
              </span>
            )}
          </p>

          {!isPublicView && (
            <button
              onClick={() => setIsInningsBreakModalOpen(true)}
              className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm inline-flex items-center gap-2 shadow-lg shadow-emerald-500/20 mt-2"
            >
              <Play className="w-4 h-4 fill-current" />
              Setup 2nd Innings Openers
            </button>
          )}
        </div>
      )}

      {/* MATCH COMPLETED BANNER */}
      {match.status === 'Completed' && (
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-emerald-950/40 border border-emerald-500/40 text-center space-y-3">
            <Award className="w-12 h-12 text-amber-400 mx-auto animate-bounce" />
            <h3 className="text-2xl font-black text-white">Match Concluded</h3>
            <p className="text-base text-emerald-400 font-bold">{match.result?.summaryText}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SponsorAdSlot
              placement="match_result"
              variant="result_badge"
              tournamentId={match.tournamentId}
              matchId={match.id}
            />
            <SponsorAdSlot
              placement="player_of_match"
              variant="player_of_match"
              playerOfMatchName={(match.result as any)?.playerOfTheMatch?.name || match.result?.playerOfTheMatchName || 'Player of the Match'}
              tournamentId={match.tournamentId}
              matchId={match.id}
            />
          </div>
        </div>
      )}

      {/* ORGANIZED ESSENTIAL TABS: OVERVIEW, SCORECARD, COMMENTARY */}
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 max-w-md">
          {[
            { id: 'live_feed', label: 'Overview' },
            { id: 'scorecard', label: 'Scorecard' },
            { id: 'commentary', label: 'Commentary' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB: GRAPHICS STUDIO */}
        {activeTab === 'graphics_studio' && (
          <CricSphereGraphicsStudio match={match} />
        )}

        {/* TAB: SCORECARD */}
        {activeTab === 'scorecard' && <ScorecardView match={match} />}

        {/* TAB: LIVE FEED (When viewing from non-console mode) */}
        {activeTab === 'live_feed' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Match Information</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-slate-500">Venue:</span>
                  <p className="font-semibold text-white">{match.venue}</p>
                </div>
                <div>
                  <span className="text-slate-500">Match Format:</span>
                  <p className="font-semibold text-white">{match.format} ({match.totalOvers} ov)</p>
                </div>
                <div>
                  <span className="text-slate-500">Ball Type:</span>
                  <p className="font-semibold text-white">{match.ballType}</p>
                </div>
                <div>
                  <span className="text-slate-500">Max Per Bowler:</span>
                  <p className="font-semibold text-white">{match.maxOversPerBowler} Overs</p>
                </div>
              </div>
            </div>

            {/* Recent Commentary Snippets */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Recent Deliveries</h4>
              {currentInnings.balls.slice(-5).reverse().map((b) => {
                const badge = formatDeliveryBadge(b, {
                  widePenalty: match.rules?.wideRuns || 1,
                  noBallPenalty: match.rules?.noBallRuns || 1,
                });
                return (
                  <div
                    key={b.id}
                    className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono font-bold text-emerald-400 flex-shrink-0">
                        {b.overNumber}.{b.ballNumberInOver}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] whitespace-nowrap flex-shrink-0 ${
                          badge.kind === 'wicket'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : badge.kind === 'wide' || badge.kind === 'noball'
                            ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                            : badge.kind === 'bye' || badge.kind === 'legbye'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : badge.kind === 'six' || badge.kind === 'four'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-slate-300 font-medium truncate">{b.commentary}</span>
                    </div>
                    <span className="text-slate-500 font-mono text-[10px] flex-shrink-0">
                      {new Date(b.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: BALL COMMENTARY */}
        {activeTab === 'commentary' && (
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Complete Delivery Log</h4>
              <span className="text-[11px] text-slate-400">{currentInnings.balls.length} deliveries recorded</span>
            </div>

            {/* Commentary Ad Strip */}
            <SponsorAdSlot
              placement="ball_commentary"
              variant="compact_strip"
              tournamentId={match.tournamentId}
              matchId={match.id}
            />

            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-2">
              {currentInnings.balls.slice().reverse().map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-start gap-3 text-xs"
                >
                  <div className="w-10 h-8 rounded-lg bg-slate-800 flex items-center justify-center font-mono font-bold text-emerald-400 flex-shrink-0">
                    {b.overNumber}.{b.ballNumberInOver}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1">
                      <span>{b.bowlerName} to {b.strikerName}</span>
                      <span className="font-bold text-white flex items-center gap-1.5">
                        {b.extraType && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono text-[10px]">
                            {formatDeliveryBadge(b, { widePenalty: match.rules?.wideRuns || 1, noBallPenalty: match.rules?.noBallRuns || 1 }).label}
                          </span>
                        )}
                        <span>{b.isWicket ? 'WICKET' : `${b.totalBallRuns} runs`}</span>
                      </span>
                    </div>
                    <p className="text-slate-200">{b.commentary}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: INFO & PLAYING CONDITIONS */}
        {activeTab === 'info' && (
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
                Match Regulations & Playing Conditions
              </h4>
              <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-medium">
                MCC Laws of Cricket & ICC Standard
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block mb-0.5">Venue:</span>
                <p className="font-bold text-white">{match.venue}</p>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Match Format:</span>
                <p className="font-bold text-white">{match.format} ({match.totalOvers} ov)</p>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Ball Specification:</span>
                <p className="font-bold text-white">{match.ballType}</p>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Max Per Bowler:</span>
                <p className="font-bold text-white">{match.maxOversPerBowler} Overs</p>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Balls Per Over:</span>
                <p className="font-bold text-white">{match.rules?.ballsPerOver || (match as any).ruleConfig?.ballsPerOver || 6} Balls</p>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Wide Penalty:</span>
                <p className="font-bold text-white">+{match.rules?.wideRuns || (match as any).ruleConfig?.wideRuns || 1} Run</p>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">No Ball Penalty:</span>
                <p className="font-bold text-white">+{match.rules?.noBallRuns || (match as any).ruleConfig?.noBallRuns || 1} Run & Free Hit</p>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Toss Outcome:</span>
                <p className="font-bold text-emerald-400">
                  {match.toss ? `${(match.toss as any).wonByTeamName || match.toss.winnerTeamName || 'Winner'} elected to ${match.toss.decision}` : 'Setup Pending'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )}

      {/* WICKET MODAL (Easy Cricket Manual Batter & Fielder Entry) */}
      {isWicketModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-6 text-white shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-black text-rose-400">Record Wicket Dismissal</h3>
              <button onClick={() => setIsWicketModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-bold block mb-1">Dismissed Batsman *</label>
                <select
                  value={selectedOutPlayerId}
                  onChange={(e) => setSelectedOutPlayerId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
                >
                  <option value={striker?.playerId}>{striker?.name} (Striker)</option>
                  <option value={nonStriker?.playerId}>{nonStriker?.name} (Non-Striker)</option>
                </select>
              </div>

              <div>
                <label className="text-slate-300 font-bold block mb-1">Wicket Type *</label>
                <select
                  value={wicketType}
                  onChange={(e) => setWicketType(e.target.value as any)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
                >
                  <option value="Bowled">Bowled</option>
                  <option value="Caught">Caught</option>
                  <option value="LBW">LBW</option>
                  <option value="Run Out">Run Out</option>
                  <option value="Stumped">Stumped</option>
                  <option value="Hit Wicket">Hit Wicket</option>
                  <option value="Retired Hurt">Retired Hurt</option>
                </select>
              </div>

              {(wicketType === 'Caught' || wicketType === 'Run Out' || wicketType === 'Stumped') && (
                <div className="space-y-1.5">
                  <label className="text-slate-300 font-bold block">
                    Fielder ({bowlingSquad?.teamName || 'Bowling Team'}) — Optional
                  </label>
                  <input
                    type="text"
                    value={fielderNameInput}
                    onChange={(e) => {
                      setFielderNameInput(formatCapitalizedPlayerName(e.target.value));
                      setSelectedFielderId('');
                    }}
                    placeholder="Type fielder name (auto-capitalized)"
                    autoCapitalize="words"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                  {bowlingMatchPlayerIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {bowlingMatchPlayerIds.map((id) => {
                        const fName = getPlayerName(id);
                        const isPicked =
                          selectedFielderId === id ||
                          fielderNameInput.trim().toLowerCase() === fName.toLowerCase();
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              setSelectedFielderId(id);
                              setFielderNameInput(fName);
                            }}
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${
                              isPicked
                                ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                                : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-cyan-400'
                            }`}
                          >
                            {fName}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold block">
                  Incoming New Batsman ({battingSquad?.teamName || 'Batting Team'}) *
                </label>
                <input
                  type="text"
                  value={newBatsmanNameInput}
                  onChange={(e) => {
                    setNewBatsmanNameInput(formatCapitalizedPlayerName(e.target.value));
                    setSelectedNewBatsmanId('');
                  }}
                  placeholder="Type new batter name (auto-capitalized)"
                  autoCapitalize="words"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                />
                {remainingBatsmenIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {remainingBatsmenIds.map((id) => {
                      const bName = getPlayerName(id);
                      const isPicked =
                        selectedNewBatsmanId === id ||
                        newBatsmanNameInput.trim().toLowerCase() === bName.toLowerCase();
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setSelectedNewBatsmanId(id);
                            setNewBatsmanNameInput(bName);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                            isPicked
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                              : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-emerald-400'
                          }`}
                        >
                          {bName}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => setIsWicketModalOpen(false)}
                className="px-4 py-2 rounded-xl text-slate-400 hover:text-white text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmWicket}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs"
              >
                Confirm Dismissal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OVER CHANGE MODAL (Easy Cricket Manual Bowler Entry) */}
      {isOverChangeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-6 text-white shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-white">
                {currentInnings.lastBallCompletedOver
                  ? `Over ${currentInnings.oversBowled} Complete • Select Next Bowler`
                  : 'Change Bowler'}
              </h3>
              <button
                type="button"
                onClick={() => setIsOverChangeModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              {currentInnings.lastBallCompletedOver
                ? `Choose or type the next bowler to begin the new over. Consecutive overs or exceeding ${match.maxOversPerBowler} overs are blocked.`
                : `Type a new bowler name manually or pick a bowler added in this match. Consecutive overs or exceeding ${match.maxOversPerBowler} overs are blocked.`}
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Bowler Name *</label>
                <input
                  type="text"
                  value={nextBowlerNameInput}
                  onChange={(e) => {
                    setNextBowlerNameInput(formatCapitalizedPlayerName(e.target.value));
                    setSelectedNextBowlerId('');
                  }}
                  placeholder="Type bowler name (auto-capitalized)"
                  autoCapitalize="words"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>

              {bowlingMatchPlayerIds.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                    Players Added in This Match ({bowlingSquad?.teamName})
                  </span>
                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                    {bowlingMatchPlayerIds.map((id) => {
                      const quota = cricketEngine.getBowlerQuotaStatus(match, id);
                      const pName = getPlayerName(id);
                      const isPicked =
                        selectedNextBowlerId === id ||
                        nextBowlerNameInput.trim().toLowerCase() === pName.toLowerCase();
                      return (
                        <button
                          key={id}
                          type="button"
                          disabled={!quota.isEligible}
                          onClick={() => {
                            setSelectedNextBowlerId(id);
                            setNextBowlerNameInput(pName);
                          }}
                          className={`w-full px-3 py-2 rounded-xl border text-left text-xs flex items-center justify-between transition ${
                            !quota.isEligible
                              ? 'bg-slate-950/60 border-slate-800 text-slate-500 cursor-not-allowed opacity-60'
                              : isPicked
                              ? 'bg-emerald-500/20 border-emerald-400 text-white font-bold'
                              : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:border-emerald-400'
                          }`}
                        >
                          <span className="font-semibold truncate">{pName}</span>
                          <span className="text-[11px] text-slate-400 shrink-0 ml-2">
                            {quota.oversFormatted} ov · {quota.statusText}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-800">
              {currentInnings.lastBallCompletedOver ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsOverChangeModalOpen(false);
                    handleUndoLastBall();
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold"
                >
                  Undo Last Ball
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsOverChangeModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white text-xs font-semibold"
                >
                  {currentInnings.lastBallCompletedOver ? 'Close' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmBowlerChange}
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                >
                  Confirm Bowler
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2ND INNINGS SETUP MODAL (Easy Cricket Manual Openers) */}
      {isInningsBreakModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-6 text-white shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-white">Setup 2nd Innings Openers</h3>
            <p className="text-xs text-slate-400">
              {match.innings1.bowlingTeamName} is chasing {match.innings2?.target || match.innings1.totalRuns + 1} runs. Type the openers &amp; bowler manually (first letter auto-capitalizes).
            </p>

            {(() => {
              const teamAIsBattingFirst = match.battingFirstTeamId === match.teamA?.teamId;
              const chaseBattingSquad = teamAIsBattingFirst ? match.teamB : match.teamA;
              const chaseBowlingSquad = teamAIsBattingFirst ? match.teamA : match.teamB;
              const chaseBatIds = Array.from(
                new Set([...(chaseBattingSquad?.playingXI || []), ...(chaseBattingSquad?.squadPlayerIds || [])])
              );
              const chaseBowlIds = Array.from(
                new Set([...(chaseBowlingSquad?.playingXI || []), ...(chaseBowlingSquad?.squadPlayerIds || [])])
              );

              return (
                <div className="space-y-3 text-xs">
                  <div className="space-y-1.5">
                    <label className="text-slate-300 font-bold block">Striker ({chaseBattingSquad?.teamName || 'Batting Team'}) *</label>
                    <input
                      type="text"
                      value={inn2StrikerName}
                      onChange={(e) => {
                        setInn2StrikerName(formatCapitalizedPlayerName(e.target.value));
                        setInn2StrikerId('');
                      }}
                      placeholder="Type striker name"
                      autoCapitalize="words"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                    {chaseBatIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {chaseBatIds.map((id) => {
                          const pName = getPlayerName(id);
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => {
                                setInn2StrikerId(id);
                                setInn2StrikerName(pName);
                              }}
                              className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${
                                inn2StrikerId === id || inn2StrikerName.trim().toLowerCase() === pName.toLowerCase()
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-emerald-400'
                              }`}
                            >
                              {pName}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-300 font-bold block">Non-Striker ({chaseBattingSquad?.teamName || 'Batting Team'}) *</label>
                    <input
                      type="text"
                      value={inn2NonStrikerName}
                      onChange={(e) => {
                        setInn2NonStrikerName(formatCapitalizedPlayerName(e.target.value));
                        setInn2NonStrikerId('');
                      }}
                      placeholder="Type non-striker name"
                      autoCapitalize="words"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                    {chaseBatIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {chaseBatIds.map((id) => {
                          const pName = getPlayerName(id);
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => {
                                setInn2NonStrikerId(id);
                                setInn2NonStrikerName(pName);
                              }}
                              className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${
                                inn2NonStrikerId === id || inn2NonStrikerName.trim().toLowerCase() === pName.toLowerCase()
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-emerald-400'
                              }`}
                            >
                              {pName}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-300 font-bold block">Opening Bowler ({chaseBowlingSquad?.teamName || 'Bowling Team'}) *</label>
                    <input
                      type="text"
                      value={inn2BowlerName}
                      onChange={(e) => {
                        setInn2BowlerName(formatCapitalizedPlayerName(e.target.value));
                        setInn2BowlerId('');
                      }}
                      placeholder="Type opening bowler name"
                      autoCapitalize="words"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                    />
                    {chaseBowlIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {chaseBowlIds.map((id) => {
                          const pName = getPlayerName(id);
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => {
                                setInn2BowlerId(id);
                                setInn2BowlerName(pName);
                              }}
                              className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${
                                inn2BowlerId === id || inn2BowlerName.trim().toLowerCase() === pName.toLowerCase()
                                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-cyan-400'
                              }`}
                            >
                              {pName}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="flex items-center justify-end gap-2 pt-3">
              <button
                onClick={() => setIsInningsBreakModalOpen(false)}
                className="px-4 py-2 rounded-xl text-slate-400 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleStartSecondInnings}
                className="px-5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
              >
                Begin 2nd Innings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK JUMP TO 2ND INNINGS (MANUAL TARGET) MODAL */}
      {isTargetJumpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <form
            onSubmit={handleConfirmTargetJump}
            className="bg-slate-900 border border-amber-400/35 w-full max-w-md rounded-2xl p-6 text-white shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Start 2nd Innings (Target)</h3>
                  <p className="text-xs text-slate-400">
                    Enter the target to begin 2nd innings scoring immediately.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsTargetJumpModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <p className="font-semibold text-slate-300 mb-1.5">Which Team is Chasing? *</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTargetJumpChasingSide('teamA')}
                    className={`min-h-[42px] px-3 py-2 rounded-xl font-bold truncate border transition ${
                      targetJumpChasingSide === 'teamA'
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {match.teamA?.teamName || 'Team A'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetJumpChasingSide('teamB')}
                    className={`min-h-[42px] px-3 py-2 rounded-xl font-bold truncate border transition ${
                      targetJumpChasingSide === 'teamB'
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {match.teamB?.teamName || 'Team B'}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-amber-300 mb-1">
                  Target Runs (To Win) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={999}
                  required
                  autoFocus
                  value={targetJumpRuns}
                  onChange={(e) => setTargetJumpRuns(e.target.value)}
                  placeholder="e.g. 125"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-amber-400/60 rounded-xl text-lg font-black text-white font-mono tabular-nums placeholder-slate-500 focus:outline-none focus:border-amber-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-400 mb-1">
                    1st Inn. Wickets (Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={targetJumpWickets}
                    onChange={(e) => setTargetJumpWickets(e.target.value)}
                    placeholder="0–10"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white font-mono tabular-nums placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-400 mb-1">
                    1st Inn. Overs (Optional)
                  </label>
                  <input
                    type="text"
                    value={targetJumpOvers}
                    onChange={(e) => setTargetJumpOvers(e.target.value)}
                    placeholder={`${match.totalOvers}.0`}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white font-mono tabular-nums placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              {Number(targetJumpRuns) >= 1 && (
                <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200 font-semibold">
                  {targetJumpChasingSide === 'teamA'
                    ? match.teamB?.teamName || 'Team B'
                    : match.teamA?.teamName || 'Team A'}{' '}
                  scored {Math.max(0, Math.round(Number(targetJumpRuns)) - 1)}/
                  {targetJumpWickets.trim() === '' ? 0 : Math.min(10, Math.max(0, parseInt(targetJumpWickets, 10) || 0))}
                  {' · '}
                  {targetJumpChasingSide === 'teamA'
                    ? match.teamA?.teamName || 'Team A'
                    : match.teamB?.teamName || 'Team B'}{' '}
                  needs <span className="font-mono font-black text-white">{Math.round(Number(targetJumpRuns))}</span> runs.
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsTargetJumpModalOpen(false)}
                className="px-4 py-2 rounded-xl text-slate-400 hover:text-white text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition"
              >
                Set Target &amp; Continue
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SCORER MANUAL ADD / MANAGE PLAYERS MODAL */}
      {isAddPlayerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-3xl p-5 text-white shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-black text-white">Add Match Players Manually</h3>
                  <p className="text-[11px] text-slate-400">
                    Players added here stay strictly inside this match.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddPlayerModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Team Switcher Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => setAddPlayerSide('batting')}
                className={`py-2 px-3 rounded-lg text-xs font-bold truncate transition ${
                  addPlayerSide === 'batting'
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {battingSquad?.teamName || 'Batting'} ({battingMatchPlayerIds.length})
              </button>
              <button
                type="button"
                onClick={() => setAddPlayerSide('bowling')}
                className={`py-2 px-3 rounded-lg text-xs font-bold truncate transition ${
                  addPlayerSide === 'bowling'
                    ? 'bg-cyan-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {bowlingSquad?.teamName || 'Bowling'} ({bowlingMatchPlayerIds.length})
              </button>
            </div>

            <form onSubmit={handleAddManualPlayerDuringMatch} className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={manualPlayerNameInput}
                  onChange={(e) => setManualPlayerNameInput(formatCapitalizedPlayerName(e.target.value))}
                  placeholder="Type player name (auto-capitalized)"
                  autoCapitalize="words"
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                />
                <select
                  value={manualPlayerRoleInput}
                  onChange={(e) => setManualPlayerRoleInput(e.target.value as any)}
                  className="bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-emerald-400"
                >
                  <option value="Batter">Batter</option>
                  <option value="Bowler">Bowler</option>
                  <option value="All-rounder">All-round</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition"
              >
                <Plus className="w-4 h-4" />
                Add to {addPlayerSide === 'batting' ? battingSquad?.teamName : bowlingSquad?.teamName}
              </button>
            </form>

            {addPlayerFeedback && (
              <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
                {addPlayerFeedback}
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Current Match Players
              </span>
              {(addPlayerSide === 'batting' ? battingMatchPlayerIds : bowlingMatchPlayerIds).length === 0 ? (
                <p className="text-xs text-slate-500 italic py-4 text-center">
                  No players added yet for this team.
                </p>
              ) : (
                (addPlayerSide === 'batting' ? battingMatchPlayerIds : bowlingMatchPlayerIds).map((id, idx) => {
                  const pName = getPlayerName(id);
                  const isBattingNow =
                    id === currentInnings.currentStrikerId || id === currentInnings.currentNonStrikerId;
                  const isBowlingNow = id === currentInnings.currentBowlerId;
                  return (
                    <div
                      key={id}
                      className="px-3 py-2 rounded-xl bg-slate-800/70 border border-slate-700/70 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="w-5 h-5 rounded-full bg-slate-700 text-slate-300 text-[10px] font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-semibold text-white truncate">{pName}</span>
                      </div>
                      {isBattingNow && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                          Crease
                        </span>
                      )}
                      {isBowlingNow && (
                        <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-bold">
                          Bowling
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* LIVE SCORING OVERLAY 1: FULL SCORECARD (Same Page) */}
      {isScorecardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl max-h-[92vh] rounded-3xl p-4 sm:p-6 text-white shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 flex-shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-sky-400" />
                <h3 className="text-base font-black text-white">Full Match Scorecard</h3>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
                  {match.teamA?.shortName || match.teamA?.teamName || 'Team A'} vs {match.teamB?.shortName || match.teamB?.teamName || 'Team B'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleManualRefresh}
                  disabled={isRefreshing}
                  className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-bold flex items-center gap-1 transition active:scale-95"
                  title="Refresh Scorecard with latest ball"
                >
                  <RotateCw className={`w-3.5 h-3.5 text-sky-400 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">Refresh</span>
                </button>
                <button
                  onClick={() => setIsScorecardModalOpen(false)}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                  title="Close and return to scoring"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto flex-1 mt-3 pr-1">
              <ScorecardView match={match} />
            </div>
          </div>
        </div>
      )}

      {/* LIVE SCORING OVERLAY 2: BALL-BY-BALL STATS & COMMENTARY (Same Page) */}
      {isCommentaryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-3xl max-h-[92vh] rounded-3xl p-4 sm:p-6 text-white shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 flex-shrink-0">
              <div className="flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-black text-white">Match Stats & Ball-by-Ball Commentary</h3>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-emerald-400 font-mono">
                  {currentInnings.balls.length} Deliveries
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleManualRefresh}
                  disabled={isRefreshing}
                  className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-bold flex items-center gap-1 transition active:scale-95"
                  title="Refresh Deliveries"
                >
                  <RotateCw className={`w-3.5 h-3.5 text-sky-400 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">Refresh</span>
                </button>
                <button
                  onClick={() => setIsCommentaryModalOpen(false)}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                  title="Close and return to scoring"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto flex-1 mt-3 space-y-4 pr-1">
              {/* Quick Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Score</span>
                  <span className="text-lg font-black text-white font-mono">{currentInnings.totalRuns}/{currentInnings.wickets}</span>
                  <span className="text-[10px] text-slate-400 block font-mono">({currentInnings.oversBowled} ov)</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Current RR</span>
                  <span className="text-lg font-black text-emerald-400 font-mono">{crr}</span>
                  <span className="text-[10px] text-slate-400 block font-mono">Req: {rrr}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Extras</span>
                  <span className="text-lg font-black text-amber-400 font-mono">{currentInnings.extras.total}</span>
                  <span className="text-[10px] text-slate-400 block font-mono">w{currentInnings.extras.wides} nb{currentInnings.extras.noBalls}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Boundaries</span>
                  <span className="text-lg font-black text-sky-400 font-mono">
                    {currentInnings.balls.filter(b => b.batterRuns === 4 && !b.extraType).length * 4 + currentInnings.balls.filter(b => b.batterRuns === 6 && !b.extraType).length * 6}
                  </span>
                  <span className="text-[10px] text-slate-400 block">
                    {currentInnings.balls.filter(b => b.batterRuns === 4 && !b.extraType).length}×4, {currentInnings.balls.filter(b => b.batterRuns === 6 && !b.extraType).length}×6
                  </span>
                </div>
              </div>

              {/* Complete Delivery Commentary Feed */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">All Innings Deliveries</h4>
                {currentInnings.balls.length === 0 ? (
                  <p className="text-xs text-slate-500 italic p-6 text-center">First delivery ready to be recorded...</p>
                ) : (
                  currentInnings.balls.slice().reverse().map((b) => (
                    <div
                      key={b.id}
                      className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-start gap-3 text-xs"
                    >
                      <div className="w-12 h-8 rounded-lg bg-slate-800 flex items-center justify-center font-mono font-bold text-emerald-400 flex-shrink-0">
                        {b.overNumber}.{b.ballNumberInOver}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1">
                          <span className="truncate font-semibold text-slate-300">{b.bowlerName} to {b.strikerName}</span>
                          <span className="font-black text-white flex-shrink-0 ml-2 flex items-center gap-1.5">
                            {b.extraType && (
                              <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono text-[10px]">
                                {formatDeliveryBadge(b, { widePenalty: match.rules?.wideRuns || 1, noBallPenalty: match.rules?.noBallRuns || 1 }).label}
                              </span>
                            )}
                            {b.isWicket ? (
                              <span className="text-rose-400">WICKET</span>
                            ) : (
                              `${b.totalBallRuns} ${b.totalBallRuns === 1 ? 'run' : 'runs'}`
                            )}
                          </span>
                        </div>
                        <p className="text-slate-200 text-xs leading-relaxed">{b.commentary || 'Delivery completed.'}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LIVE SCORING OVERLAY 3: MATCH INFO & PLAYING RULES (Same Page) */}
      {isInfoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-xl max-h-[92vh] rounded-3xl p-4 sm:p-6 text-white shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 flex-shrink-0">
              <div className="flex items-center gap-2">
                <Info className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-black text-white">Match Information & Rules</h3>
              </div>
              <button
                onClick={() => setIsInfoModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                title="Close and return to scoring"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto flex-1 mt-3 space-y-4 pr-1">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Venue</span>
                  <p className="font-bold text-white text-sm">{match.venue || 'Cricket Ground'}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Match Format</span>
                  <p className="font-bold text-white text-sm">{match.format} ({match.totalOvers} overs)</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Ball Type</span>
                  <p className="font-bold text-white text-sm">{match.ballType || 'Leather (Red)'}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Max Overs Per Bowler</span>
                  <p className="font-bold text-white text-sm">{match.maxOversPerBowler} Overs</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Balls Per Over</span>
                  <p className="font-bold text-white text-sm">{match.rules?.ballsPerOver || 6} Balls</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Penalty Runs</span>
                  <p className="font-bold text-white text-sm">Wide: +{match.rules?.wideRuns || 1} | NoBall: +{match.rules?.noBallRuns || 1}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 col-span-2">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Toss Result</span>
                  <p className="font-bold text-emerald-400 text-sm">
                    {match.toss ? `${(match.toss as any).wonByTeamName || match.toss.winnerTeamName || 'Toss winner'} won toss & elected to ${match.toss.decision}` : 'Toss information not recorded'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL MATCH PROTOCOL MODAL */}
      <MatchWorkflowModal
        match={match}
        isOpen={isWorkflowModalOpen}
        onClose={() => setIsWorkflowModalOpen(false)}
        onWorkflowComplete={(updated) => {
          setMatch(updated);
          setIsWorkflowModalOpen(false);
        }}
        currentRole={currentRole}
      />

      {/* SHARE MATCH MODAL */}
      <ShareMatchModal
        match={match as any}
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        onMatchUpdated={(updated) => setMatch({ ...updated })}
      />

      {/* LIVE BROADCAST OVERLAY MODAL */}
      <BroadcastOverlayModal
        match={match}
        isOpen={isBroadcastOverlayModalOpen}
        onClose={() => setIsBroadcastOverlayModalOpen(false)}
        onOverlayUpdated={(updated) => {
          setMatch((prev) => ({ ...prev, broadcastOverlay: updated }));
        }}
      />
    </div>
  );
};
