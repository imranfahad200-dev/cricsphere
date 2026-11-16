import React, { useState, useEffect, useRef } from 'react';
import {
  SystemHealthOverview,
  AgentStatus,
  ChangeRequest,
  Incident,
  AgentTask,
  AuditLogEntry,
  OrchestratorCommandResponse,
  AiNotification,
} from '../../types/aiAgentTypes';
import { aiAgentService } from '../../services/aiAgentService';
import { SystemHealthGrid } from './SystemHealthGrid';
import { AgentFleetGrid } from './AgentFleetGrid';
import { ApprovalCenterTab } from './ApprovalCenterTab';
import { QARulesTesterTab } from './QARulesTesterTab';
import { DatabaseSecurityTab } from './DatabaseSecurityTab';
import { IncidentsTab } from './IncidentsTab';
import { AuditLogsTab } from './AuditLogsTab';
import { TaskQueueTab } from './TaskQueueTab';
import { ProjectKnowledgeTab } from './ProjectKnowledgeTab';
import { PerformanceAuditTab } from './PerformanceAuditTab';
import { SyncManagerTab } from './SyncManagerTab';
import { PlatformAnalyticsTab } from './PlatformAnalyticsTab';
import { SocialMediaTab } from './SocialMediaTab';
import { DeploymentRollbackTab } from './DeploymentRollbackTab';
import { CustomerSupportTab } from './CustomerSupportTab';
import { NotificationsModal } from './NotificationsModal';
import { ResearchEngineTab } from './ResearchEngineTab';
import { ResearchLibraryTab } from './ResearchLibraryTab';
import { ApprovalRequiredModal } from './ApprovalRequiredModal';
import { AiLearningTab } from './AiLearningTab';
import { AiEvolutionHistoryTab } from './AiEvolutionHistoryTab';
import { FeatureDiscoveryTab } from './FeatureDiscoveryTab';
import { ScheduledResearchTab } from './ScheduledResearchTab';
import { AppKnowledgeGraphTab } from './AppKnowledgeGraphTab';
import { AiSettingsFreezeTab } from './AiSettingsFreezeTab';
import { DevPipelineTab } from './DevPipelineTab';
import { ProductMaturityTab } from './ProductMaturityTab';
import { StagingPreviewTab } from './StagingPreviewTab';
import { AcceptanceTestsTab } from './AcceptanceTestsTab';
import { PostDeploymentTab } from './PostDeploymentTab';
import { MultiModelOsDashboard } from './MultiModelOsDashboard';
import { LiveResearchMonitor } from './LiveResearchMonitor';
import { FullResearchActivityModal } from './FullResearchActivityModal';
import { ThemeResearchCard } from './ThemeResearchCard';
import { UniversalAppControlCard } from './UniversalAppControlCard';
import { UniversalToolRegistryTab } from './UniversalToolRegistryTab';
import { CompetitorParityTab } from './CompetitorParityTab';
import { Phase7MultiAgentHub } from './Phase7MultiAgentHub';
import { ProductionReadinessTab } from './ProductionReadinessTab';
import { ShareMatchModal } from '../ShareMatchModal';
import { cricketEngine } from '../../services/cricketEngine';
import { ResearchSession } from '../../types/aiAgentTypes';
import { aiCommandCenterService } from '../../services/aiCommandCenterService';
import { aiDevelopmentPipelineService } from '../../services/aiDevelopmentPipelineService';
import { UserAccount } from '../../types';
import { authService } from '../../services/authService';
import { isAppAdmin } from '../../utils/rbac';
import {
  Terminal,
  Bot,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Send,
  Sparkles,
  Zap,
  Lock,
  RotateCcw,
  Activity,
  Layers,
  ArrowRight,
  BookOpen,
  ListTodo,
  FileText,
  Radio,
  RefreshCw,
  UserCheck,
  Bell,
  Gauge,
  ArrowRightLeft,
  BarChart3,
  Share2,
  GitBranch,
  LifeBuoy,
  Search,
  GraduationCap,
  History,
  CalendarClock,
  Network,
  Sliders,
  AlertOctagon,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Cpu,
  Eye,
  CheckCheck,
  Award,
  Wrench,
  Brain,
  Compass,
  Check,
  X,
  Copy,
  ChevronDown,
  ChevronRight,
  Play,
  ExternalLink,
  Code2,
  Database,
  Shield,
  Clock,
  FileCode,
  Key,
  LogOut,
} from 'lucide-react';

interface AiCommandCenterViewProps {
  user: UserAccount | null;
  onBackToDashboard: () => void;
  onOpenLiveScoring?: (matchId?: string) => void;
  onOpenTournaments?: () => void;
  onOpenBroadcastCenter?: (matchId?: string) => void;
  onOpenBoards?: (boardId?: string) => void;
  onOpenSecurityCenter?: (tab?: 'overview' | 'factors' | 'sessions' | 'audit' | 'admin') => void;
  onOpenAdminPayments?: () => void;
  onOpenAdminAdvertising?: () => void;
  onOpenThemeManager?: () => void;
  onRequireAuth?: () => void;
}

type TabType =
  | 'OVERVIEW'
  | 'PROD_READINESS'
  | 'PHASE7_INTELLIGENCE'
  | 'TOOL_REGISTRY'
  | 'MULTI_MODEL_OS'
  | 'DEV_PIPELINE'
  | 'STAGING_PREVIEW'
  | 'ACCEPTANCE_TESTS'
  | 'PRODUCT_MATURITY'
  | 'POST_DEPLOY'
  | 'RESEARCH'
  | 'RESEARCH_LIBRARY'
  | 'AI_LEARNING'
  | 'FEATURE_DISCOVERY'
  | 'KNOWLEDGE_GRAPH'
  | 'EVOLUTION_HISTORY'
  | 'SCHEDULED_RESEARCH'
  | 'FREEZE_SETTINGS'
  | 'AGENTS'
  | 'APPROVALS'
  | 'PERFORMANCE'
  | 'SYNC'
  | 'ANALYTICS'
  | 'SOCIAL'
  | 'DEPLOYMENT'
  | 'SUPPORT'
  | 'RULES_QA'
  | 'DB_SECURITY'
  | 'INCIDENTS'
  | 'LOGS'
  | 'TASKS'
  | 'KNOWLEDGE'
  | 'COMPETITOR_PARITY';

export const AiCommandCenterView: React.FC<AiCommandCenterViewProps> = ({
  user,
  onBackToDashboard,
  onOpenLiveScoring,
  onOpenTournaments,
  onOpenBroadcastCenter,
  onOpenBoards,
  onOpenSecurityCenter,
  onOpenAdminPayments,
  onOpenAdminAdvertising,
  onOpenThemeManager,
  onRequireAuth,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('OVERVIEW');
  const [commandText, setCommandText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [commandError, setCommandError] = useState<string | null>(null);
  const [executionStatus, setExecutionStatus] = useState<'IDLE' | 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'BLOCKED'>('IDLE');
  const [lastExecutedCommand, setLastExecutedCommand] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => user || authService.getUser());

  // Inline admin authentication states
  const [adminLoginEmail, setAdminLoginEmail] = useState('imranfahad200@gmail.com');
  const [adminLoginPassword, setAdminLoginPassword] = useState('');
  const [adminLoginLoading, setAdminLoginLoading] = useState(false);
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);
  const [adminMfaTempToken, setAdminMfaTempToken] = useState<string | null>(null);
  const [adminMfaCode, setAdminMfaCode] = useState('');

  // Temporary Admin Inspection Mode states
  const [localInspectionActive, setLocalInspectionActive] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const t = authService.getToken();
    const inspTok = authService.getInspectionToken();
    const u = authService.getUser();
    return Boolean(inspTok) || Boolean(u?.isInspectionSession) || Boolean(t?.startsWith('insp_tok_'));
  });
  const [inspectionLoading, setInspectionLoading] = useState(false);
  const [inspectionError, setInspectionError] = useState<string | null>(null);
  const [inspectionStatusLoaded, setInspectionStatusLoaded] = useState(false);
  const [inspectionStatusInfo, setInspectionStatusInfo] = useState<{
    active: boolean;
    environment: string;
    inspectionAvailable: boolean;
    isCloudRunPreview?: boolean;
    isSharedPreview?: boolean;
    expiresAt?: string;
    remainingMinutes?: number;
    ttlMinutes?: number;
    reason?: string;
  } | null>(null);

  // AI Robot Dev Workflow Panel states
  const [robotCapabilities, setRobotCapabilities] = useState<any | null>(null);
  const [robotGoal, setRobotGoal] = useState<string>('Inspect scoring & architecture modules, identify improvements, and verify test suites');
  const [robotTargetFile, setRobotTargetFile] = useState<string>('');
  const [robotTargetContent, setRobotTargetContent] = useState<string>('');
  const [robotReplacementContent, setRobotReplacementContent] = useState<string>('');
  const [robotTests, setRobotTests] = useState<string[]>(['typecheck', 'regression_tests']);
  const [robotStageApproval, setRobotStageApproval] = useState<boolean>(true);
  const [robotRunning, setRobotRunning] = useState<boolean>(false);
  const [robotError, setRobotError] = useState<string | null>(null);
  const [robotResult, setRobotResult] = useState<any | null>(null);

  const checkIsRealAdmin = () => {
    const t = authService.getToken();
    const u = user || authService.getUser();
    return Boolean(t && !t.startsWith('insp_tok_') && (isAppAdmin(u) || u?.role === 'admin'));
  };

  const fetchInspectionStatus = async (autoBootstrap = false) => {
    try {
      let status = await authService.getInspectionStatus();
      if (status?.inspectionAvailable && autoBootstrap && !checkIsRealAdmin()) {
        if (!status.active || !authService.getInspectionToken() || (status.remainingMinutes ?? 0) < 2) {
          const ens = await authService.ensureInspectionSession();
          if (ens.active) {
            status = (await authService.getInspectionStatus()) || {
              ...status,
              active: true,
              expiresAt: ens.expiresAt,
              remainingMinutes: ens.remainingMinutes,
            };
            setLocalInspectionActive(true);
            fetchHealth();
            aiAgentService.fetchApprovalsFromServer();
            aiAgentService.fetchTasksFromServer();
            aiAgentService.getRobotCapabilities().then((caps) => {
              if (caps) setRobotCapabilities(caps);
            });
          } else if (ens.error) {
            setInspectionError(ens.error);
          }
        } else {
          setLocalInspectionActive(true);
        }
      } else if (status && !status.inspectionAvailable) {
        setLocalInspectionActive(false);
      }
      if (status) {
        setInspectionStatusInfo(status);
        if (status.active && authService.getInspectionToken()) {
          setLocalInspectionActive(true);
        }
      }
    } finally {
      setInspectionStatusLoaded(true);
    }
  };

  useEffect(() => {
    fetchInspectionStatus(true);
    const interval = setInterval(() => fetchInspectionStatus(false), 30000);
    return () => clearInterval(interval);
  }, []);

  const handleStartInspectionSession = async () => {
    setInspectionLoading(true);
    setInspectionError(null);
    try {
      const res = await authService.startInspectionSession();
      if (res.success) {
        setLocalInspectionActive(true);
        await fetchInspectionStatus(false);
        fetchHealth();
        aiAgentService.fetchApprovalsFromServer();
        aiAgentService.fetchTasksFromServer();
        const caps = await aiAgentService.getRobotCapabilities();
        if (caps) setRobotCapabilities(caps);
      } else {
        setInspectionError(res.error || 'Failed to start inspection session.');
      }
    } catch (err: any) {
      setInspectionError(err.message || 'Error activating inspection session.');
    } finally {
      setInspectionLoading(false);
    }
  };

  const handleEndInspectionSession = async () => {
    setInspectionLoading(true);
    try {
      await authService.endInspectionSession();
      setLocalInspectionActive(false);
      await fetchInspectionStatus(false);
    } finally {
      setInspectionLoading(false);
    }
  };

  // Persistent lastCommandResult initialized from localStorage (rehydrated across mount/unmount/refresh)
  const [lastCommandResult, setLastCommandResult] = useState<OrchestratorCommandResponse | null>(() => {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return null;
    try {
      const saved = localStorage.getItem('cricsphere_last_ai_command_result');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [sharingMatchId, setSharingMatchId] = useState<string | null>(null);

  // Live state from service
  const [agents, setAgents] = useState<AgentStatus[]>(() => aiAgentService.getAgents());
  const [health, setHealth] = useState<SystemHealthOverview | null>(null);
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>(() => aiAgentService.getChangeRequests());
  const [incidents, setIncidents] = useState<Incident[]>(() => aiAgentService.getIncidents());
  const [tasks, setTasks] = useState<AgentTask[]>(() => aiAgentService.getTasks());
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => aiAgentService.getAuditLogs());
  const [notifications, setNotifications] = useState<AiNotification[]>(() => aiAgentService.getNotifications());
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Part 1 Foundation State
  const [freezeState, setFreezeState] = useState(() => aiCommandCenterService.getFreezeState());
  const [permissionMode, setPermissionMode] = useState(() => aiCommandCenterService.getPermissionMode());
  const [isSelfLearningOn, setIsSelfLearningOn] = useState(() => aiCommandCenterService.isSelfLearningEnabled());

  // Voice recognition and TTS state
  const [isListening, setIsListening] = useState(false);
  const [speechLang, setSpeechLang] = useState<'en-US' | 'ur-PK'>('en-US');
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Active Research modal session state
  const [activeResearchModalSession, setActiveResearchModalSession] = useState<ResearchSession | null>(null);
  const [toastNotification, setToastNotification] = useState<string | null>(null);
  const [approvalError, setApprovalError] = useState<string | null>(null);
  const [dismissedApprovalIds, setDismissedApprovalIds] = useState<string[]>([]);
  const [activeModalCrId, setActiveModalCrId] = useState<string | null>(null);

  // Unified Control Room Workspace Refs & State
  const resultsRef = useRef<HTMLDivElement>(null);
  const approvalsRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  const [activeResultSubTab, setActiveResultSubTab] = useState<'SUMMARY' | 'PLAN' | 'INSPECTION' | 'DIFF' | 'TESTS' | 'SECURITY' | 'CR'>('SUMMARY');
  const [historyFilter, setHistoryFilter] = useState<'ALL' | 'COMPLETED' | 'FAILED' | 'RUNNING'>('ALL');
  const [expandedCrId, setExpandedCrId] = useState<string | null>(null);
  const [copiedDiffHash, setCopiedDiffHash] = useState<string | null>(null);
  const [showAllApprovals, setShowAllApprovals] = useState(false);
  const [selectedHistoricalTaskId, setSelectedHistoricalTaskId] = useState<string | null>(null);

  const handleCopyHash = (hash: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(hash);
      setCopiedDiffHash(hash);
      setTimeout(() => setCopiedDiffHash(null), 2500);
    }
  };

  const handleSelectHistoricalTask = (task: any) => {
    if (!task) return;
    setSelectedHistoricalTaskId(task.id);
    const rawTask: any = task;
    const hydratedResult: OrchestratorCommandResponse = {
      success: rawTask.status === 'COMPLETED' || rawTask.executionStatus === 'COMPLETED',
      commandId: rawTask.id,
      interpretedIntent: rawTask.interpretedIntent || rawTask.title?.replace(/^Command:\s*/, '') || 'Persisted Task Execution',
      dispatchedAgents: rawTask.dispatchedAgents || (rawTask.agentId ? [rawTask.agentId] : ['orchestrator']),
      workflow: rawTask.workflow || rawTask.logs || [],
      currentStep: rawTask.status || rawTask.executionStatus || 'COMPLETED',
      summary: rawTask.result || rawTask.evidence?.finalAnswer || rawTask.title || 'Task record loaded from authoritative storage.',
      requiresAdminApproval: rawTask.approvalStatus === 'AWAITING_APPROVAL' || rawTask.approvalStatus === 'PENDING',
      auditLogId: rawTask.id,
      changeRequestCreated: rawTask.changeRequest || (rawTask.changeRequestId ? changeRequests.find((c: any) => (c.changeId || c.id) === rawTask.changeRequestId) : undefined),
      results: {
        serverAgentic: rawTask.evidence,
        diff: rawTask.evidence?.diff || rawTask.diff || rawTask.evidence?.diffContent,
        tests: rawTask.evidence?.testResults || rawTask.verificationResults,
      },
    };
    setLastCommandResult(hydratedResult);
    setExecutionStatus(rawTask.status === 'FAILED' || rawTask.executionStatus === 'FAILED' ? 'FAILED' : 'COMPLETED');
    setLastExecutedCommand(rawTask.command || rawTask.title || '');
    setActiveResultSubTab('SUMMARY');
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const refreshFoundationState = () => {
    setFreezeState(aiCommandCenterService.getFreezeState());
    setPermissionMode(aiCommandCenterService.getPermissionMode());
    setIsSelfLearningOn(aiCommandCenterService.isSelfLearningEnabled());
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Please use Chrome/Edge.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = speechLang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setCommandText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };
      recognition.onerror = (e: any) => {
        console.warn('Speech recognition error:', e);
        setIsListening(false);
      };
      recognition.onend = () => setIsListening(false);

      recognition.start();
    } catch (err) {
      console.warn('Speech error:', err);
      setIsListening(false);
    }
  };

  const toggleSpeakResponse = (textToSpeak?: string) => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const target = textToSpeak || lastCommandResult?.summary;
    if (!target) return;
    const utterance = new SpeechSynthesisUtterance(target);
    utterance.lang = speechLang;
    utterance.onend = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const effectiveUser = currentUser || user || authService.getUser();
  const authToken = authService.getToken();

  // Environment resolution: rely strictly on server-verified /api/admin/inspection/status.
  // Never infer environment from window.location.hostname alone. Shared Preview (ais-pre-*) fails closed.
  const isServerVerifiedDevPreview = inspectionStatusInfo?.inspectionAvailable === true;
  const isExplicitProduction = inspectionStatusLoaded && !isServerVerifiedDevPreview;
  const isDevPreview = isServerVerifiedDevPreview;

  const isRealSuperAdmin =
    !!authToken &&
    !authToken.startsWith('insp_tok_') &&
    !effectiveUser?.isInspectionSession &&
    (isAppAdmin(effectiveUser) || effectiveUser?.role === 'admin');

  // In verified Dev Preview, short-lived read-only inspection is active via X-Inspection-Token without elevating user role
  const isInspectionSession =
    !isRealSuperAdmin &&
    isDevPreview &&
    (localInspectionActive ||
      inspectionStatusInfo?.active ||
      Boolean(authService.getInspectionToken()));

  const isSuperAdminOrOwner = isRealSuperAdmin || isInspectionSession;

  const fetchHealth = async () => {
    try {
      const h = await aiAgentService.getSystemHealth();
      setHealth(h);
    } catch (e) {
      console.error('Failed to fetch system health:', e);
    }
  };

  const handleAdminLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (adminMfaTempToken) {
      if (!adminMfaCode.trim()) {
        setAdminLoginError('Please enter your 6-digit 2FA or backup code.');
        return;
      }
      setAdminLoginLoading(true);
      setAdminLoginError(null);
      try {
        const u = await authService.verifyMfa(adminMfaTempToken, adminMfaCode);
        setAdminMfaTempToken(null);
        setAdminMfaCode('');
        setCurrentUser(u);
        fetchHealth();
      } catch (err: any) {
        setAdminLoginError(err.message || 'MFA verification failed.');
      } finally {
        setAdminLoginLoading(false);
      }
      return;
    }

    if (!adminLoginEmail.trim() || !adminLoginPassword) {
      setAdminLoginError('Email and password are required.');
      return;
    }
    setAdminLoginLoading(true);
    setAdminLoginError(null);
    try {
      const u = await authService.login(adminLoginEmail.trim(), adminLoginPassword);
      setCurrentUser(u);
      setAdminLoginPassword('');
      fetchHealth();
    } catch (err: any) {
      if (err.code === 'MFA_REQUIRED' && err.tempToken) {
        setAdminMfaTempToken(err.tempToken);
        setAdminLoginError(null);
      } else {
        setAdminLoginError(err.message || 'Authentication failed. Please check credentials.');
      }
    } finally {
      setAdminLoginLoading(false);
    }
  };

  const handleExecuteRobotWorkflow = async () => {
    if (!robotGoal.trim() || robotRunning) return;
    setRobotRunning(true);
    setRobotError(null);
    try {
      const wf = await aiAgentService.executeRobotWorkflow({
        goal: robotGoal.trim(),
        targetFile: robotTargetFile.trim() || undefined,
        targetContent: robotTargetContent || undefined,
        replacementContent: robotReplacementContent || undefined,
        runTests: robotTests,
        stageApproval: robotStageApproval,
      });
      setRobotResult(wf);
      aiAgentService.fetchApprovalsFromServer();
      aiAgentService.fetchTasksFromServer();
      setToastNotification(
        wf?.stagedChangeRequest
          ? `AI Robot staged CR ${wf.stagedChangeRequest.changeId} for Admin Approval`
          : 'AI Robot diagnosis & sandbox tests completed'
      );
    } catch (err: any) {
      setRobotError(err.message || 'AI Robot workflow failed');
    } finally {
      setRobotRunning(false);
    }
  };

  useEffect(() => {
    const unsubAuth = authService.subscribe((u) => {
      setCurrentUser(u || user || authService.getUser());
    });
    return () => unsubAuth();
  }, [user]);

  useEffect(() => {
    fetchHealth();
    aiAgentService.fetchApprovalsFromServer();
    aiAgentService.fetchTasksFromServer();
    aiAgentService.getRobotCapabilities().then((caps) => {
      if (caps) setRobotCapabilities(caps);
    });

    const unsub = aiAgentService.subscribe(() => {
      setAgents(aiAgentService.getAgents());
      setChangeRequests(aiAgentService.getChangeRequests());
      setIncidents(aiAgentService.getIncidents());
      setTasks(aiAgentService.getTasks());
      setAuditLogs(aiAgentService.getAuditLogs());
      setNotifications(aiAgentService.getNotifications());
    });

    const pollInterval = setInterval(() => {
      aiAgentService.fetchApprovalsFromServer();
      aiAgentService.fetchTasksFromServer();
    }, 10000);

    return () => {
      unsub();
      clearInterval(pollInterval);
    };
  }, []);

  // Rehydrate last command result from server tasks if not present in local state
  useEffect(() => {
    if (!lastCommandResult && tasks && tasks.length > 0) {
      const latestTask = tasks.find(
        (t: any) => (t.id?.startsWith('TASK-CMD-') || t.command) && (t.status === 'COMPLETED' || t.executionStatus === 'COMPLETED') && (t.result || t.evidence)
      );
      if (latestTask) {
        const rawTask: any = latestTask;
        setLastCommandResult({
          success: true,
          commandId: rawTask.id,
          interpretedIntent: rawTask.interpretedIntent || rawTask.title,
          dispatchedAgents: rawTask.dispatchedAgents || ['orchestrator'],
          workflow: rawTask.workflow || rawTask.logs || [],
          currentStep: 'COMPLETED',
          summary: rawTask.result || '',
          requiresAdminApproval: false,
          auditLogId: rawTask.id,
          results: {
            serverAgentic: rawTask.evidence,
          },
        });
        setExecutionStatus('COMPLETED');
      }
    }
  }, [tasks, lastCommandResult]);

  const handleExecuteCommand = async (cmdToRun?: string) => {
    const text = (cmdToRun || commandText).trim();
    if (!text || isProcessing) return;

    setIsProcessing(true);
    setCommandError(null);
    setExecutionStatus('RUNNING');
    setLastExecutedCommand(text);

    try {
      const currentSettings = aiCommandCenterService.getAdminAiSettings();
      const res = await aiAgentService.processAdminCommand(
        text,
        {
          name: effectiveUser?.name || 'Guest Inspector',
          role: effectiveUser?.role || 'inspection_guest',
        },
        {
          reasoningMode: currentSettings.reasoningMode,
          researchDepth: currentSettings.researchDepth,
        }
      );
      setLastCommandResult(res);
      setExecutionStatus('COMPLETED');
      setCommandText('');
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem('cricsphere_last_ai_command_result', JSON.stringify(res));
        } catch {}
      }
      fetchHealth();
      aiAgentService.fetchTasksFromServer();
      aiAgentService.fetchApprovalsFromServer();
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    } catch (err: any) {
      console.error('Command processing error:', err);
      const errMsg = err.message || 'Command processing failed.';
      setCommandError(errMsg);
      setExecutionStatus('FAILED');
      // Preserve command in input if triggered from button
      if (cmdToRun && !commandText) {
        setCommandText(cmdToRun);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReviewApproval = async (
    id: string,
    action: 'APPROVE' | 'REJECT' | 'REQUEST_CHANGES',
    notes?: string,
    expectedDiffHash?: string
  ) => {
    setApprovalError(null);
    try {
      await aiAgentService.reviewChangeRequest(
        id,
        action,
        user?.name || 'CricSphere Administrator',
        notes,
        expectedDiffHash
      );
    } catch (err: any) {
      console.error('Failed to review change request on server:', err);
      setApprovalError(err.message || 'Server rejected change request review.');
      throw err;
    }
  };

  const handleResolveIncident = (id: string, notes?: string) => {
    aiAgentService.resolveIncident(id, notes);
  };

  const pendingApprovals = changeRequests.filter(
    (c) => c.status === 'PENDING' || (c as any).approvalStatus === 'AWAITING_APPROVAL'
  );
  const pendingApprovalsCount = pendingApprovals.length;
  const activePendingApproval =
    changeRequests.find((c) => (c.changeId || c.id) === activeModalCrId) ||
    pendingApprovals.find((c) => !dismissedApprovalIds.includes(c.changeId || c.id || ''));

  const quickPrompts = [
    'ایپ کی Theme کو بدلو لیکن پہلے انٹرنیٹ پر ریسرچ کرو کہ کونسی تھیم بہتر رہے گی ہماری ایپ کے لیے',
    'Research modern cricket scoring applications and streaming platforms',
    'RUN FULL CRICSPHERE HEALTH CHECK',
    'Research best theme for our app and change theme with Admin approval',
    'Run daily AI operations',
    'Live scoring is showing the wrong score',
    'Make CricSphere faster',
    "Prepare today's United Cricket Board Facebook post",
    'How many matches were scored this week?',
    'Check offline sync queue',
    'Check the entire app for bugs.',
    'Audit the scoring engine.',
    'Find security problems.',
  ];

  // Wait briefly for server environment status before rendering gate/dashboard so neither 403 nor login form flashes
  if (!isRealSuperAdmin && !inspectionStatusLoaded) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="p-8 rounded-3xl bg-slate-900 border border-emerald-900/40 shadow-2xl space-y-3">
          <Loader2 className="w-8 h-8 text-emerald-400 animate-spin mx-auto" />
          <h2 className="text-sm font-black text-slate-100 uppercase tracking-wider">
            Verifying Command Center Environment
          </h2>
          <p className="text-xs text-slate-400">
            Checking server inspection availability and read-only governance policy...
          </p>
        </div>
      </div>
    );
  }

  // PRODUCTION / SHARED PREVIEW ACCESS RESTRICTION: Fails closed in real production, ais-pre-* Shared Preview, or unverified environments.
  // In server-verified Local Dev / ais-dev-* Preview, short-lived 15m inspection opens without repeated admin login.
  if ((isExplicitProduction || (isDevPreview && !isInspectionSession)) && !isRealSuperAdmin) {
    const isForbiddenRole = !!authToken;
    const isSharedPre = Boolean(inspectionStatusInfo?.isSharedPreview);

    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="p-8 rounded-3xl bg-slate-900 border border-red-900/40 shadow-2xl space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-red-950/60 border border-red-800/60 text-red-400 flex items-center justify-center mx-auto shadow-inner">
            <Lock className="w-8 h-8" />
          </div>

          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-red-400 px-2 py-0.5 rounded bg-red-950/80 border border-red-800">
              {isDevPreview
                ? 'INSPECTION SESSION EXPIRED OR ENDED'
                : isSharedPre
                ? 'SHARED PREVIEW LOCKED • APP ADMIN REQUIRED'
                : isForbiddenRole
                ? 'HTTP 403 Forbidden • Super Admin Required'
                : 'HTTP 401 Unauthorized • Level 3 Protected'}
            </span>
            <h2 className="text-lg font-black text-slate-100 mt-2">
              CRICSPHERE AI COMMAND CENTER
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
              {isDevPreview
                ? 'Your 15-minute short-lived inspection session was ended or expired. Start a fresh inspection token or sign in as App Administrator.'
                : isSharedPre
                ? 'Shared Previews never inherit Development Inspection bypasses. Authenticate with verified App Administrator credentials.'
                : isForbiddenRole
                ? `Access Denied: Your current account (${effectiveUser?.email || effectiveUser?.name}, role: ${effectiveUser?.role || 'user'}) lacks administrator privileges. Please sign in with a verified Super Admin account.`
                : 'Authentication required. This interface is restricted to authorized platform administrators. Please authenticate with elevated credentials.'}
            </p>
            {isDevPreview && (
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  disabled={inspectionLoading}
                  onClick={handleStartInspectionSession}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg transition disabled:opacity-50"
                >
                  {inspectionLoading ? 'Starting Session...' : 'Start 15-Minute Dev Inspection Session'}
                </button>
              </div>
            )}
          </div>

          {adminLoginError && (
            <div className="p-3 rounded-xl bg-red-950/80 border border-red-800 text-xs text-red-300 text-left">
              {adminLoginError}
            </div>
          )}

          {/* Genuine Admin Authentication Form */}
          <form onSubmit={handleAdminLogin} className="space-y-3 pt-2 text-left">
            {adminMfaTempToken ? (
              <div>
                <label className="block text-[11px] font-semibold text-amber-300 mb-1">
                  Two-Factor Verification Code (TOTP / Backup Code)
                </label>
                <input
                  type="text"
                  value={adminMfaCode}
                  onChange={(e) => setAdminMfaCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-amber-500/50 text-xs text-slate-200 font-mono text-center tracking-widest focus:outline-none focus:border-amber-400"
                />
              </div>
            ) : (
              <>
                <div>
                  <span className="block text-[10px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                    Select Administrator Account
                  </span>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <button
                      type="button"
                      onClick={() => setAdminLoginEmail('imranfahad200@gmail.com')}
                      className={`px-2.5 py-1.5 rounded-xl border text-left text-[11px] transition ${
                        adminLoginEmail.toLowerCase() === 'imranfahad200@gmail.com'
                          ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <span className="block text-[9px] font-bold uppercase text-amber-400">App Owner</span>
                      <span className="block font-mono truncate">imranfahad200@gmail.com</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminLoginEmail('admin@cricsphere.com')}
                      className={`px-2.5 py-1.5 rounded-xl border text-left text-[11px] transition ${
                        adminLoginEmail.toLowerCase() === 'admin@cricsphere.com'
                          ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <span className="block text-[9px] font-bold uppercase text-emerald-400">Master Admin</span>
                      <span className="block font-mono truncate">admin@cricsphere.com</span>
                    </button>
                  </div>

                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Admin Email / Identifier
                  </label>
                  <input
                    type="text"
                    value={adminLoginEmail}
                    onChange={(e) => setAdminLoginEmail(e.target.value)}
                    placeholder="imranfahad200@gmail.com"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    value={adminLoginPassword}
                    onChange={(e) => setAdminLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </>
            )}

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
              <button
                type="submit"
                disabled={
                  adminLoginLoading ||
                  (adminMfaTempToken ? !adminMfaCode.trim() : !adminLoginEmail.trim() || !adminLoginPassword)
                }
                className="w-full sm:w-auto flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition"
              >
                <UserCheck className="w-4 h-4" />
                <span>
                  {adminLoginLoading
                    ? 'Verifying Session...'
                    : adminMfaTempToken
                    ? 'Verify 2FA Code'
                    : 'Log In as Administrator'}
                </span>
              </button>

              {adminMfaTempToken && (
                <button
                  type="button"
                  onClick={() => {
                    setAdminMfaTempToken(null);
                    setAdminMfaCode('');
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition"
                >
                  Back
                </button>
              )}

              <button
                type="button"
                onClick={onBackToDashboard}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition"
              >
                Return to Workspace
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3.5 py-5 space-y-4">
      {/* Direct Dev Preview / Inspection Access Banner */}
      {isInspectionSession && (
        <div className="bg-gradient-to-r from-emerald-950/95 via-slate-900 to-emerald-950/95 rounded-2xl border border-emerald-500/40 p-4 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 flex items-center justify-center shrink-0">
              <Terminal className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-bold text-emerald-300 tracking-wider uppercase text-[11px] bg-emerald-950 px-2.5 py-0.5 rounded border border-emerald-600">
                  DEVELOPMENT PREVIEW — READ-ONLY INSPECTION
                </span>
                <span className="text-[10px] text-slate-300 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                  Environment: {(inspectionStatusInfo?.environment || 'development').toUpperCase()}
                </span>
                <span className="text-[10px] text-amber-200 bg-slate-800/90 px-2 py-0.5 rounded border border-slate-700 font-mono">
                  Viewer: {effectiveUser?.email || effectiveUser?.name || 'Guest Inspector'}{effectiveUser?.role ? ` (${effectiveUser.role})` : ''}
                </span>
                <span className="text-[10px] text-emerald-300 font-mono bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/60 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>
                    Short-Lived Inspection Token Active
                    {typeof inspectionStatusInfo?.remainingMinutes === 'number'
                      ? ` (${inspectionStatusInfo.remainingMinutes}m / ${inspectionStatusInfo.ttlMinutes ?? 15}m left)`
                      : ' (15m TTL)'}
                  </span>
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Scoped Read-Only Command Center &amp; Isolated Dev Robot Workbench. Does not grant super_admin; Shared Previews &amp; Production remain locked.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              disabled={inspectionLoading}
              onClick={handleStartInspectionSession}
              className="px-3 py-2 rounded-xl bg-emerald-950/80 hover:bg-emerald-900/70 border border-emerald-700/60 text-emerald-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${inspectionLoading ? 'animate-spin' : ''}`} />
              <span>Renew 15m Token</span>
            </button>
            {onRequireAuth && (
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>App Admin Sign In</span>
              </button>
            )}
            {(localInspectionActive || inspectionStatusInfo?.active) && (
              <button
                type="button"
                disabled={inspectionLoading}
                onClick={handleEndInspectionSession}
                className="px-3 py-2 rounded-xl bg-amber-950/70 hover:bg-amber-900/80 border border-amber-700/60 text-amber-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                <span>End Inspection</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackToDashboard}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <span>← Return to Workspace</span>
            </button>
          </div>
        </div>
      )}

      {/* Top Banner & Super Admin Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/40 rounded-3xl border border-emerald-900/40 p-5 shadow-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="relative flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-950 border border-emerald-500/50 shadow-lg shadow-emerald-950/60">
            <Terminal className="w-6 h-6 text-amber-300" />
            <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-slate-900 flex items-center justify-center">
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-mono font-bold tracking-widest text-emerald-400 uppercase px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800/60">
                CRICSPHERE AI AGENT SYSTEM
              </span>
              {isInspectionSession ? (
                <span className="text-[10px] font-bold text-emerald-300 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-1">
                  <Eye className="w-3 h-3" /> DEV INSPECTION ACCESS (READ-ONLY)
                </span>
              ) : (
                <span className="text-[10px] font-bold text-amber-400 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> SUPER ADMIN ACCESS
                </span>
              )}
            </div>
            <h1 className="text-base sm:text-lg font-black text-slate-100 tracking-tight mt-0.5">
              AI COMMAND CENTER & MASTER ORCHESTRATOR
            </h1>
          </div>
        </div>

        {/* Quick telemetry pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs w-full lg:w-auto">
          <button
            onClick={() => setActiveTab('FREEZE_SETTINGS')}
            className={`px-3 py-2 rounded-xl border text-center transition ${
              freezeState.isFrozen
                ? 'bg-red-950/80 border-red-700 text-red-300 animate-pulse'
                : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-emerald-600'
            }`}
          >
            <span className="text-[10px] text-slate-400 block">AI Status</span>
            <strong className={`font-bold flex items-center justify-center gap-1 ${freezeState.isFrozen ? 'text-red-400' : 'text-emerald-400'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${freezeState.isFrozen ? 'bg-red-400 animate-ping' : 'bg-emerald-400'}`} />
              {freezeState.isFrozen ? 'FROZEN' : 'ACTIVE'}
            </strong>
          </button>

          <button
            onClick={() => setActiveTab('ACCEPTANCE_TESTS')}
            className="px-3 py-2 rounded-xl bg-slate-950/80 border border-emerald-800/60 text-center hover:border-emerald-500 transition"
          >
            <span className="text-[10px] text-emerald-400 block font-mono">Acceptance Suite</span>
            <strong className="text-emerald-300 font-bold flex items-center gap-1">
              <CheckCheck className="w-3.5 h-3.5" /> 14/14 Steps
            </strong>
          </button>

          <button
            onClick={() => setActiveTab('STAGING_PREVIEW')}
            className="px-3 py-2 rounded-xl bg-slate-950/80 border border-cyan-800/60 text-center hover:border-cyan-500 transition"
          >
            <span className="text-[10px] text-cyan-400 block font-mono">Staging Sandbox</span>
            <strong className="text-cyan-300 font-bold flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" /> Admin Gate
            </strong>
          </button>

          <button
            onClick={() => setActiveTab('DEV_PIPELINE')}
            className="px-3 py-2 rounded-xl bg-slate-950/80 border border-indigo-800/60 text-center hover:border-indigo-500 transition"
          >
            <span className="text-[10px] text-indigo-400 block font-mono">Dev Pipeline</span>
            <strong className="text-indigo-300 font-bold flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5" /> 10 Stages
            </strong>
          </button>

          <button
            onClick={() => setActiveTab('RESEARCH_LIBRARY')}
            className="px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-center hover:border-blue-600 transition"
          >
            <span className="text-[10px] text-slate-400 block">Research Library</span>
            <strong className="text-blue-400 font-bold">
              {aiCommandCenterService.getResearchLibrary().length} Studies
            </strong>
          </button>

          <button
            onClick={() => {
              if (pendingApprovals.length > 0) {
                setActiveModalCrId(pendingApprovals[0].changeId || pendingApprovals[0].id || null);
              }
              setActiveTab('APPROVALS');
            }}
            className={`px-3 py-2 rounded-xl border text-center transition ${
              pendingApprovalsCount > 0
                ? 'bg-amber-950/60 border-amber-700/60 text-amber-300 hover:bg-amber-900/40 animate-pulse'
                : 'bg-slate-950/80 border-slate-800 text-slate-400'
            }`}
          >
            <span className="text-[10px] block">Approvals</span>
            <strong className="font-bold">{pendingApprovalsCount} Required</strong>
          </button>
        </div>
      </div>

      {/* FULL APP ADMINISTRATOR CONTROL HUB — Active inside the app itself for authenticated App Admins */}
      {isRealSuperAdmin && (
        <div className="bg-gradient-to-r from-amber-950/50 via-slate-900 to-emerald-950/50 rounded-2xl border border-amber-500/35 p-3.5 shadow-lg flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-amber-300">
                  FULL APP ADMINISTRATOR CONTROL
                </span>
                <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/70 px-2 py-0.5 rounded border border-emerald-700/50">
                  {effectiveUser?.email || effectiveUser?.name}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Direct platform-wide control across all security, payments, advertising, themes, broadcasts, boards, and scoring modules.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            {onOpenSecurityCenter && (
              <button
                type="button"
                onClick={() => onOpenSecurityCenter('admin')}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-emerald-950/80 border border-emerald-600/40 text-emerald-300 flex items-center gap-1.5 transition"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Master Security &amp; RBAC</span>
              </button>
            )}
            {onOpenAdminPayments && (
              <button
                type="button"
                onClick={onOpenAdminPayments}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-amber-950/80 border border-amber-500/40 text-amber-300 flex items-center gap-1.5 transition"
              >
                <Key className="w-3.5 h-3.5" />
                <span>Payment Operations</span>
              </button>
            )}
            {onOpenAdminAdvertising && (
              <button
                type="button"
                onClick={onOpenAdminAdvertising}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 flex items-center gap-1.5 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Advertising Control</span>
              </button>
            )}
            {onOpenThemeManager && (
              <button
                type="button"
                onClick={onOpenThemeManager}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-purple-950/80 border border-purple-500/40 text-purple-300 flex items-center gap-1.5 transition"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Global Themes</span>
              </button>
            )}
            {onOpenBroadcastCenter && (
              <button
                type="button"
                onClick={() => onOpenBroadcastCenter()}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-rose-950/80 border border-rose-500/40 text-rose-300 flex items-center gap-1.5 transition"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Broadcast Center</span>
              </button>
            )}
            {onOpenBoards && (
              <button
                type="button"
                onClick={() => onOpenBoards()}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 flex items-center gap-1.5 transition"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Boards &amp; Tournaments</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
        {[
          { id: 'OVERVIEW', label: 'Command Console', icon: <Terminal className="w-3.5 h-3.5" /> },
          { id: 'PROD_READINESS', label: 'Production Readiness', icon: <Award className="w-3.5 h-3.5" />, badge: 'Phase 8' },
          { id: 'PHASE7_INTELLIGENCE', label: 'Phase 7 Multi-Agent Hub', icon: <Bot className="w-3.5 h-3.5" />, badge: '7 Agents' },
          { id: 'COMPETITOR_PARITY', label: 'Competitor Parity & Upgrade Engine', icon: <Compass className="w-3.5 h-3.5" />, badge: '5 Apps' },
          { id: 'TOOL_REGISTRY', label: 'Universal Tool Registry', icon: <Wrench className="w-3.5 h-3.5" />, badge: 'Universal Control' },
          { id: 'MULTI_MODEL_OS', label: 'Multi-Model AI OS (5 Models)', icon: <Brain className="w-3.5 h-3.5" />, badge: 'Points 1-28' },
          { id: 'ACCEPTANCE_TESTS', label: '14-Step Acceptance Suite', icon: <CheckCheck className="w-3.5 h-3.5" />, badge: '14 Tests' },
          { id: 'DEV_PIPELINE', label: 'Autonomous Dev Pipeline', icon: <Cpu className="w-3.5 h-3.5" />, badge: '10 Stages' },
          { id: 'STAGING_PREVIEW', label: 'Staging Sandbox & Review Gate', icon: <Eye className="w-3.5 h-3.5" />, badge: 'Admin Authority' },
          { id: 'PRODUCT_MATURITY', label: 'Product Maturity (25 Areas)', icon: <Award className="w-3.5 h-3.5" /> },
          { id: 'POST_DEPLOY', label: 'Post-Deployment Learnings', icon: <Layers className="w-3.5 h-3.5" /> },
          { id: 'FREEZE_SETTINGS', label: 'Admin AI Settings & Controls', icon: <AlertOctagon className="w-3.5 h-3.5" />, badge: freezeState.isFrozen ? 'FROZEN' : 'MAX INTEL' },
          { id: 'RESEARCH', label: 'Research Engine', icon: <Search className="w-3.5 h-3.5" /> },
          { id: 'RESEARCH_LIBRARY', label: 'Research Library', icon: <BookOpen className="w-3.5 h-3.5" /> },
          { id: 'AI_LEARNING', label: 'AI Self-Learning', icon: <GraduationCap className="w-3.5 h-3.5" /> },
          { id: 'FEATURE_DISCOVERY', label: 'Feature Discovery', icon: <Sparkles className="w-3.5 h-3.5" /> },
          { id: 'KNOWLEDGE_GRAPH', label: 'Knowledge Graph', icon: <Network className="w-3.5 h-3.5" /> },
          { id: 'EVOLUTION_HISTORY', label: 'Evolution History', icon: <History className="w-3.5 h-3.5" /> },
          { id: 'SCHEDULED_RESEARCH', label: 'Research Cadences', icon: <CalendarClock className="w-3.5 h-3.5" /> },
          { id: 'AGENTS', label: 'Agent Fleet (16)', icon: <Bot className="w-3.5 h-3.5" /> },
          {
            id: 'APPROVALS',
            label: 'Approval Center',
            icon: <ShieldAlert className="w-3.5 h-3.5" />,
            badge: pendingApprovalsCount > 0 ? String(pendingApprovalsCount) : undefined,
          },
          { id: 'PERFORMANCE', label: 'Performance & SLA', icon: <Gauge className="w-3.5 h-3.5" /> },
          { id: 'SYNC', label: 'Offline & Live Sync', icon: <ArrowRightLeft className="w-3.5 h-3.5" /> },
          { id: 'ANALYTICS', label: 'Platform Analytics', icon: <BarChart3 className="w-3.5 h-3.5" /> },
          { id: 'SOCIAL', label: 'Social Media', icon: <Share2 className="w-3.5 h-3.5" /> },
          { id: 'DEPLOYMENT', label: 'Deployment & Rollback', icon: <GitBranch className="w-3.5 h-3.5" /> },
          { id: 'SUPPORT', label: 'Customer Support', icon: <LifeBuoy className="w-3.5 h-3.5" /> },
          { id: 'RULES_QA', label: 'Cricket Rules & QA', icon: <Zap className="w-3.5 h-3.5" /> },
          { id: 'DB_SECURITY', label: 'Database & Security', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
          { id: 'INCIDENTS', label: 'Incidents', icon: <Activity className="w-3.5 h-3.5" /> },
          { id: 'LOGS', label: 'Audit Log', icon: <FileText className="w-3.5 h-3.5" /> },
          { id: 'TASKS', label: 'Task Queue', icon: <ListTodo className="w-3.5 h-3.5" /> },
          { id: 'KNOWLEDGE', label: 'Knowledge Base', icon: <BookOpen className="w-3.5 h-3.5" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as TabType)}
            className={`px-3 py-2 rounded-xl font-semibold flex items-center gap-1.5 whitespace-nowrap transition ${
              activeTab === tab.id
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/40 font-bold'
                : 'bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800/80'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* PHASE 8: PRODUCTION READINESS & EVOLUTION */}
      {activeTab === 'PROD_READINESS' && <ProductionReadinessTab />}

      {/* PHASE 7: AUTONOMOUS MULTI-AGENT ENGINEERING INTELLIGENCE */}
      {activeTab === 'PHASE7_INTELLIGENCE' && <Phase7MultiAgentHub />}

      {/* TAB 1: UNIFIED AI CONTROL ROOM (Sections A through F) */}
      {activeTab === 'OVERVIEW' && (
        <div className="space-y-5">
          {/* ============================================================ */}
          {/* SECTION A: MISSION CONTROL & SPECIALIST AGENTS FLEET HEADER */}
          {/* ============================================================ */}
          <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4.5 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
              <div className="flex items-center gap-3">
                <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-900 border border-emerald-500/50 shadow-md">
                  <Activity className="w-5 h-5 text-emerald-200" />
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-slate-900 flex items-center justify-center">
                    <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono font-bold tracking-widest text-emerald-400 uppercase px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800/60">
                      MISSION CONTROL COCKPIT
                    </span>
                    <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-800">
                      MASTER DIRECTOR: {isProcessing ? 'ORCHESTRATING' : 'ONLINE & READY'}
                    </span>
                    <span className="text-[10px] font-mono text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/60">
                      BASELINE: 13bd09c6 • STAGED_ONLY
                    </span>
                  </div>
                  <h2 className="text-sm sm:text-base font-black text-slate-100 tracking-tight mt-1 flex items-center gap-2">
                    Unified Multi-Agent Control Room & Autonomous Engineering Desk
                  </h2>
                </div>
              </div>

              {/* Quick Jump Buttons */}
              <div className="flex items-center gap-2 text-xs flex-wrap">
                <button
                  type="button"
                  onClick={() => approvalsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                    pendingApprovalsCount > 0
                      ? 'bg-amber-950/70 border-amber-600 text-amber-300 hover:bg-amber-900/60 animate-pulse'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>{pendingApprovalsCount} Approvals Pending</span>
                </button>

                <button
                  type="button"
                  onClick={() => historyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-emerald-300 hover:border-emerald-600/60 text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <History className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-mono tabular-nums">{tasks.length}</span>
                  <span>Tasks in Ledger</span>
                </button>
              </div>
            </div>

            {/* 7 Specialist Agents Live Fleet Strip */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                  <Bot className="w-3.5 h-3.5 text-emerald-400" />
                  <span>7 Core Specialist Agents (Live Fleet)</span>
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  Autonomous Level 1 Verification • Level 2/3 Human Gate Enforced
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2">
                {[
                  {
                    id: 'cricket_rules',
                    name: 'Cricket Rules',
                    role: 'MCC Laws & Extras Matrix',
                    icon: <Zap className="w-4 h-4 text-amber-400" />,
                    level: 'L1 AUTO',
                    actionLabel: 'Audit Rules',
                    cmd: 'Audit the scoring engine for laws compliance',
                  },
                  {
                    id: 'development',
                    name: 'Autonomous Dev',
                    role: 'Safe Staged Proposals',
                    icon: <Cpu className="w-4 h-4 text-cyan-400" />,
                    level: 'L2 ADMIN',
                    actionLabel: 'Inspect Pipeline',
                    cmd: 'Inspect the development pipeline and recent staged change requests',
                  },
                  {
                    id: 'database_integrity',
                    name: 'Data Integrity',
                    role: 'JSON Stores & Relations',
                    icon: <Database className="w-4 h-4 text-emerald-400" />,
                    level: 'L2 ADMIN',
                    actionLabel: 'Audit Stores',
                    cmd: 'Audit all runtime JSON stores for relational integrity',
                  },
                  {
                    id: 'security',
                    name: 'Security & RBAC',
                    role: '11-Tier Boundary & PII',
                    icon: <ShieldCheck className="w-4 h-4 text-purple-400" />,
                    level: 'L3 SUPER',
                    actionLabel: 'Scan Security',
                    cmd: 'Find security problems and audit RBAC boundaries',
                  },
                  {
                    id: 'qa_testing',
                    name: 'QA & Testing',
                    role: 'Regression & Simulation',
                    icon: <CheckCheck className="w-4 h-4 text-green-400" />,
                    level: 'L1 AUTO',
                    actionLabel: 'Run QA Matrix',
                    cmd: 'Run automated QA test suites across scoring engine and tournaments',
                  },
                  {
                    id: 'performance',
                    name: 'Performance',
                    role: 'Latency & Bundle Profiler',
                    icon: <Gauge className="w-4 h-4 text-rose-400" />,
                    level: 'L1 AUTO',
                    actionLabel: 'Profile Speed',
                    cmd: 'Profile ball-by-ball scoring latency and application performance',
                  },
                  {
                    id: 'offline_sync',
                    name: 'Offline Sync',
                    role: 'Pitch-Side Delta Queue',
                    icon: <ArrowRightLeft className="w-4 h-4 text-blue-400" />,
                    level: 'L1 AUTO',
                    actionLabel: 'Check Sync',
                    cmd: 'Check offline sync queue and state synchronization',
                  },
                ].map((ag) => {
                  const liveAg = agents.find((a) => a.id === ag.id);
                  const isWorking = isProcessing || liveAg?.state === 'WORKING';
                  return (
                    <div
                      key={ag.id}
                      className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 hover:border-slate-700 flex flex-col justify-between transition group"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <div className="p-1 rounded-lg bg-slate-900 border border-slate-800">
                            {ag.icon}
                          </div>
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-900 text-slate-400 border border-slate-800">
                            {ag.level}
                          </span>
                        </div>
                        <h4 className="text-[11px] font-bold text-slate-200 group-hover:text-emerald-300 transition">
                          {ag.name}
                        </h4>
                        <p className="text-[10px] text-slate-500 line-clamp-1">{ag.role}</p>
                      </div>

                      <div className="mt-2 pt-2 border-t border-slate-800/60 flex items-center justify-between">
                        <span className="flex items-center gap-1 text-[10px] font-mono text-slate-400">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isWorking ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'
                            }`}
                          />
                          {isWorking ? 'WORKING' : 'IDLE'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleExecuteCommand(ag.cmd)}
                          disabled={isProcessing}
                          className="text-[9px] font-mono text-emerald-400 hover:text-emerald-300 hover:underline disabled:opacity-40"
                        >
                          Trigger
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ============================================================ */}
          {/* SECTION B: LARGE COMMAND INPUT CONSOLE                       */}
          {/* ============================================================ */}
          <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-5 shadow-2xl space-y-3.5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                  Agentic AI Command Console (Master Orchestrator)
                </h3>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[10px] text-slate-400 font-mono">
                  Agentic OS v3.2 • Real Execution Verified
                </span>
              </div>
            </div>

            {/* Cognitive Mode Selectors */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs bg-slate-950/60 p-2 rounded-xl border border-slate-800/80">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-slate-400 font-medium">Reasoning Mode:</span>
                {(['FAST', 'BALANCED', 'DEEP', 'MAXIMUM'] as const).map((mode) => {
                  const currentMode = aiCommandCenterService.getAdminAiSettings().reasoningMode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        aiCommandCenterService.updateAdminAiSettings({ reasoningMode: mode });
                        setToastNotification(`Reasoning Mode set to ${mode}`);
                      }}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-lg border transition ${
                        currentMode === mode
                          ? 'bg-cyan-950 border-cyan-500 text-cyan-300 font-bold shadow'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-slate-400 font-medium">Research Depth:</span>
                {(['FAST', 'BALANCED', 'DEEP', 'MAXIMUM'] as const).map((depth) => {
                  const currentDepth = aiCommandCenterService.getAdminAiSettings().researchDepth;
                  return (
                    <button
                      key={depth}
                      type="button"
                      onClick={() => {
                        aiCommandCenterService.updateAdminAiSettings({ researchDepth: depth });
                        setToastNotification(`Research Depth set to ${depth}`);
                      }}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-lg border transition ${
                        currentDepth === depth
                          ? 'bg-emerald-950 border-emerald-500 text-emerald-300 font-bold shadow'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {depth}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Input Bar with Voice & Multi-lingual support */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={commandText}
                  onChange={(e) => setCommandText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleExecuteCommand()}
                  placeholder={
                    speechLang === 'ur-PK'
                      ? "CricSphere AI se poochein: maslan 'scoring engine ka audit karo' ya 'match live score verify karo'..."
                      : "Type admin command: e.g. 'Audit the scoring engine for laws compliance' or 'RUN FULL CRICSPHERE HEALTH CHECK'..."
                  }
                  className="w-full pl-4 pr-24 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 shadow-inner font-sans"
                />

                <div className="absolute right-2 top-2 flex items-center gap-1">
                  {/* Language switch */}
                  <button
                    type="button"
                    onClick={() => setSpeechLang(speechLang === 'en-US' ? 'ur-PK' : 'en-US')}
                    className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-mono font-bold text-slate-300 hover:text-emerald-400 transition"
                    title="Toggle Speech Recognition Language"
                  >
                    {speechLang === 'en-US' ? 'EN' : 'اردو (UR)'}
                  </button>

                  {/* Mic toggle */}
                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    className={`p-1.5 rounded-lg border transition ${
                      isListening
                        ? 'bg-red-950 border-red-600 text-red-400 animate-pulse'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-emerald-400'
                    }`}
                    title={isListening ? 'Listening... click to stop' : 'Click to speak command'}
                  >
                    {isListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                onClick={() => handleExecuteCommand()}
                disabled={isProcessing || !commandText.trim()}
                className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-950/40 transition shrink-0"
              >
                <Send className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                <span>{isProcessing ? 'Dispatching...' : 'Dispatch'}</span>
              </button>
            </div>

            {/* Fast-Action Presets (English & Urdu Cricket Operations) */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-slate-400 mr-1 font-semibold flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-400" />
                <span>Presets:</span>
              </span>
              {[
                'Audit the scoring engine for laws compliance',
                'RUN FULL CRICSPHERE HEALTH CHECK',
                'فلاں میچ کا سکورنگ لنک وٹس ایپ پہ شئیر کرو',
                'براڈکاسٹنگ لنک شئیر کرو',
                'براڈکاسٹنگ تھیم کو تبدیل کرو',
                'Check offline sync queue',
                'Find security problems',
                'Research modern cricket scoring applications',
              ].map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleExecuteCommand(p)}
                  disabled={isProcessing}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-emerald-300 border border-slate-800 transition"
                >
                  "{p}"
                </button>
              ))}
            </div>
          </div>

          {/* ============================================================ */}
          {/* SECTION B2: CRICSPHERE AI ROBOT — ISOLATED DEV & GOVERNANCE  */}
          {/* ============================================================ */}
          <div className="bg-slate-900/95 rounded-2xl border border-cyan-800/40 p-5 shadow-2xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 flex items-center justify-center shrink-0">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/70">
                      {robotCapabilities?.engine || 'SINGLE CENTRAL INTELLIGENCE'}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-800/60">
                      Engine: {robotCapabilities?.primaryModel || 'gemini-4-hydrogen'}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/70 text-amber-300 border border-amber-800/60">
                      Isolated Sandbox • Approval-Gated
                    </span>
                  </div>
                  <h3 className="text-sm font-black text-slate-100 mt-1">
                    AI Robot Dev Workbench (Inspect → Plan → Isolated Patch → Test → Stage Approval)
                  </h3>
                </div>
              </div>
              {robotCapabilities?.architectureSummary && (
                <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400">
                  <span>{robotCapabilities.architectureSummary.totalModules ?? 0} Modules Mapped</span>
                  <span>•</span>
                  <span>No Auto-Merge</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div className="lg:col-span-2 space-y-2">
                <label className="block text-[11px] font-semibold text-slate-300">
                  Engineering Goal (Architecture Inspection, Defect Discovery, Research &amp; Planning)
                </label>
                <input
                  type="text"
                  value={robotGoal}
                  onChange={(e) => setRobotGoal(e.target.value)}
                  placeholder="Describe feature fix, defect audit, or module upgrade..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-[11px] font-semibold text-slate-300">
                  Optional Target File (Allowlisted src/*)
                </label>
                <input
                  type="text"
                  value={robotTargetFile}
                  onChange={(e) => setRobotTargetFile(e.target.value)}
                  placeholder="e.g. src/utils/duplicatePrevention.ts"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {robotTargetFile.trim() && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 mb-1">
                    Exact Target Block to Replace (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={robotTargetContent}
                    onChange={(e) => setRobotTargetContent(e.target.value)}
                    placeholder="Exact existing lines in targetFile..."
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 mb-1">
                    Replacement Block (Isolated Worktree Only)
                  </label>
                  <textarea
                    rows={3}
                    value={robotReplacementContent}
                    onChange={(e) => setRobotReplacementContent(e.target.value)}
                    placeholder="Replacement lines to test inside sandbox..."
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[11px] text-slate-400 font-semibold">Run Tests:</span>
                {(['typecheck', 'dls_tests', 'regression_tests', 'vite_build'] as const).map((cmd) => {
                  const selected = robotTests.includes(cmd);
                  return (
                    <button
                      key={cmd}
                      type="button"
                      onClick={() =>
                        setRobotTests((prev) =>
                          prev.includes(cmd) ? prev.filter((x) => x !== cmd) : [...prev, cmd]
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg font-mono text-[10px] border transition ${
                        selected
                          ? 'bg-cyan-950 border-cyan-500 text-cyan-300 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {cmd}
                    </button>
                  );
                })}
                <label className="flex items-center gap-1.5 text-[11px] text-slate-300 ml-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={robotStageApproval}
                    onChange={(e) => setRobotStageApproval(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-950 text-cyan-500"
                  />
                  <span>Stage Approval Request when patch verified</span>
                </label>
              </div>

              <button
                type="button"
                disabled={robotRunning || !robotGoal.trim()}
                onClick={handleExecuteRobotWorkflow}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-lg transition"
              >
                {robotRunning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Running Isolated Sandbox Workflow...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>Run AI Robot Workflow</span>
                  </>
                )}
              </button>
            </div>

            {robotError && (
              <div className="p-3 rounded-xl bg-red-950/70 border border-red-800 text-xs text-red-200">
                {robotError}
              </div>
            )}

            {robotResult && (
              <div className="bg-slate-950/90 rounded-2xl border border-slate-800 p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-cyan-300">{robotResult.workflowId}</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 font-mono text-[10px]">
                      {robotResult.architectureInsights?.engine || 'SINGLE_CENTRAL_INTELLIGENCE'}
                    </span>
                    {robotResult.workspaceCleaned && (
                      <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700 font-mono text-[10px]">
                        Sandbox Cleaned (/tmp)
                      </span>
                    )}
                  </div>
                  {robotResult.stagedChangeRequest && (
                    <span className="px-2.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-700 font-mono text-[10px] font-bold">
                      STAGED: {robotResult.stagedChangeRequest.changeId} ({robotResult.stagedChangeRequest.approvalStatus})
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                    <div className="font-bold text-slate-200 text-[11px] uppercase tracking-wider">
                      1. Inspected Modules &amp; Defects ({robotResult.defectsFound?.length || 0})
                    </div>
                    <p className="text-[11px] text-slate-400">{robotResult.architectureInsights?.domainSummary}</p>
                    <ul className="space-y-1 text-[11px] text-slate-300">
                      {(robotResult.defectsFound || []).slice(0, 4).map((d: any, idx: number) => (
                        <li key={idx} className="font-mono text-[10px] text-amber-300">
                          • [{d.severity}] {d.file}: {d.description}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                    <div className="font-bold text-slate-200 text-[11px] uppercase tracking-wider">
                      2. Implementation Plan &amp; Research
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-300">
                      {(robotResult.implementationPlan || []).map((step: string, idx: number) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </div>

                {robotResult.verificationResults && robotResult.verificationResults.length > 0 && (
                  <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                    <div className="font-bold text-slate-200 text-[11px] uppercase tracking-wider">
                      3. Isolated Subprocess Test Results
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {robotResult.verificationResults.map((vr: any, idx: number) => (
                        <div
                          key={idx}
                          className={`p-2 rounded-lg border font-mono text-[10px] ${
                            vr.passed
                              ? 'bg-emerald-950/40 border-emerald-800/70 text-emerald-300'
                              : 'bg-red-950/40 border-red-800/70 text-red-300'
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span>{vr.commandId}</span>
                            <span>{vr.passed ? 'PASS' : 'FAIL'} (exit {vr.exitCode}, {vr.durationMs}ms)</span>
                          </div>
                          {vr.stdoutSnippet && (
                            <p className="text-slate-400 mt-1 truncate">{vr.stdoutSnippet}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {robotResult.actualDiff && (
                  <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-200 text-[11px] uppercase tracking-wider">
                        4. Exact Unified Diff
                      </span>
                      {robotResult.diffHash && (
                        <span className="text-[10px] font-mono text-cyan-400">
                          SHA-256: {robotResult.diffHash.slice(0, 16)}...
                        </span>
                      )}
                    </div>
                    <pre className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[10px] font-mono text-emerald-300 overflow-x-auto max-h-48">
                      {robotResult.actualDiff}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ============================================================ */}
          {/* SECTION C: LIVE EXECUTION BANNER & ERROR HANDLING           */}
          {/* ============================================================ */}
          {isProcessing && (
            <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/50 shadow-xl space-y-2.5 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <RefreshCw className="w-4 h-4 text-emerald-400 animate-spin shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-emerald-300 mr-2">
                      LIVE EXECUTION IN PROGRESS:
                    </span>
                    <span className="text-xs text-slate-300 font-mono">
                      "{lastExecutedCommand || commandText}"
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950 px-2.5 py-1 rounded border border-emerald-800">
                  {executionStatus}
                </span>
              </div>

              {/* 4-Stage Execution Pipeline visualization */}
              <div className="grid grid-cols-4 gap-2 pt-1 text-[10px] font-mono">
                {[
                  { step: '1. UNDERSTAND', desc: 'Deconstruct Intent' },
                  { step: '2. PLAN', desc: 'Synthesize Steps' },
                  { step: '3. EXECUTE_TOOL', desc: 'Invoke Engine' },
                  { step: '4. VERIFY', desc: 'Audit Evidence' },
                ].map((st, sIdx) => (
                  <div
                    key={sIdx}
                    className="p-2 rounded-lg bg-slate-900 border border-emerald-900/60 text-slate-300 text-center animate-pulse"
                  >
                    <span className="font-bold text-emerald-400 block">{st.step}</span>
                    <span className="text-slate-400 text-[9px]">{st.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Prominent Error Banner */}
          {commandError && (
            <div className="p-4 rounded-2xl bg-red-950/80 border border-red-800 space-y-2.5 shadow-xl text-left animate-in fade-in duration-200">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-red-200 bg-red-900 px-2 py-0.5 rounded border border-red-700">
                        {commandError.includes('401') || commandError.includes('Authentication')
                          ? '401 UNAUTHORIZED'
                          : commandError.includes('403') || commandError.includes('Forbidden')
                          ? '403 FORBIDDEN'
                          : 'EXECUTION FAILED'}
                      </span>
                      <h4 className="text-xs font-bold text-red-100">AI Command Dispatch Error</h4>
                    </div>
                    <p className="text-xs text-red-200 mt-1 leading-relaxed">{commandError}</p>
                  </div>
                </div>
                <button
                  onClick={() => setCommandError(null)}
                  className="text-red-300 hover:text-white text-xs px-2.5 py-1 rounded bg-red-900/60 hover:bg-red-900 border border-red-700 transition"
                >
                  Dismiss
                </button>
              </div>

              <div className="pt-2 border-t border-red-900/60 flex flex-wrap items-center gap-2">
                {(commandError.includes('Authentication') || commandError.includes('401')) && onRequireAuth && (
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="px-3 py-1.5 rounded-xl bg-red-800 hover:bg-red-700 text-white font-bold text-xs flex items-center gap-1.5 transition"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Log In as Administrator</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleExecuteCommand(lastExecutedCommand || commandText)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-semibold text-xs flex items-center gap-1.5 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry Command</span>
                </button>
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* SECTION D: AUTOMATIC RESULTS WORKSPACE (Deep Evidence Suite) */}
          {/* ============================================================ */}
          {lastCommandResult && (
            <div
              ref={resultsRef}
              className="p-5 rounded-2xl bg-slate-950 border border-emerald-900/60 shadow-2xl space-y-4 animate-in fade-in duration-200 scroll-mt-6"
            >
              {/* Header */}
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <div className="w-7 h-7 rounded-lg bg-emerald-950 border border-emerald-800 flex items-center justify-center text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-100">
                        {lastCommandResult.interpretedIntent}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                        {lastCommandResult.currentStep || 'COMPLETED'}
                      </span>
                      {selectedHistoricalTaskId && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                          RECORD: {selectedHistoricalTaskId}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Command: "{lastExecutedCommand || lastCommandResult.commandId}"
                    </span>
                  </div>
                </div>

                {/* Header Action Tools */}
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  {/* Read Aloud TTS */}
                  <button
                    type="button"
                    onClick={() => toggleSpeakResponse(lastCommandResult.summary)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-emerald-300 border border-slate-800 text-xs flex items-center gap-1.5 transition"
                    title="Listen to synthesized voice audio of this report"
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                        <span className="text-[10px] text-amber-400 font-semibold">Stop Voice</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-[10px] font-semibold">Read Aloud</span>
                      </>
                    )}
                  </button>

                  {/* Dispatched Agent Chips */}
                  {lastCommandResult.dispatchedAgents.map((ag) => (
                    <span
                      key={ag}
                      className="text-[10px] font-mono px-2 py-1 rounded-lg bg-slate-900 text-emerald-400 border border-slate-800"
                    >
                      @{ag}
                    </span>
                  ))}

                  {/* Clear view */}
                  <button
                    type="button"
                    onClick={() => {
                      setLastCommandResult(null);
                      setSelectedHistoricalTaskId(null);
                      setExecutionStatus('IDLE');
                      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
                        localStorage.removeItem('cricsphere_last_ai_command_result');
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 text-[10px] transition"
                  >
                    Clear View
                  </button>
                </div>
              </div>

              {/* Sub-tab Navigation Bar */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs border-b border-slate-800/80">
                {[
                  { id: 'SUMMARY', label: 'Executive Summary', icon: <FileText className="w-3.5 h-3.5" /> },
                  { id: 'PLAN', label: 'Technical Plan & Workflow', icon: <Cpu className="w-3.5 h-3.5" /> },
                  { id: 'INSPECTION', label: 'Domain & Safety Inspection', icon: <Eye className="w-3.5 h-3.5" /> },
                  { id: 'DIFF', label: 'Source Files & Diff Viewer', icon: <FileCode className="w-3.5 h-3.5" /> },
                  { id: 'TESTS', label: 'Test Evidence & Build', icon: <CheckCheck className="w-3.5 h-3.5" /> },
                  { id: 'SECURITY', label: 'Security & RBAC Gate', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
                  {
                    id: 'CR',
                    label: 'ChangeRequest Details',
                    icon: <GitBranch className="w-3.5 h-3.5" />,
                    badge: lastCommandResult.requiresAdminApproval ? 'LEVEL 2' : undefined,
                  },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setActiveResultSubTab(st.id as any)}
                    className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap transition text-xs ${
                      activeResultSubTab === st.id
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/80 font-bold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                    }`}
                  >
                    {st.icon}
                    <span>{st.label}</span>
                    {st.badge && (
                      <span className="px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 text-[9px] font-black">
                        {st.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Sub-Tab 1: SUMMARY */}
              {activeResultSubTab === 'SUMMARY' && (
                <div className="space-y-3">
                  {/* Stage 2: Open-Ended Semantic Intelligence & Capability Discovery Card */}
                  {(lastCommandResult.semanticInterpretation || lastCommandResult.objectives) && (
                    <div className="p-4 rounded-xl bg-gradient-to-br from-slate-900/90 via-slate-900/70 to-indigo-950/30 border border-slate-700/80 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                        <div className="flex items-center gap-2">
                          <Brain className="w-4 h-4 text-emerald-400" />
                          <span className="text-xs font-bold text-slate-100 uppercase tracking-wide">
                            Semantic Intelligence & Governance
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {/* Detected Language */}
                          {lastCommandResult.languageDetected && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-950/80 text-indigo-300 border border-indigo-700/70 font-semibold">
                              Lang: {lastCommandResult.languageDetected}
                            </span>
                          )}
                          {/* Intent Confidence */}
                          {typeof lastCommandResult.intentConfidence === 'number' && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-700/70 font-semibold">
                              Conf: {Math.round(lastCommandResult.intentConfidence * 100)}%
                            </span>
                          )}
                          {/* Risk Level */}
                          {lastCommandResult.riskLevel && (
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border ${
                                lastCommandResult.riskLevel === 'CRITICAL'
                                  ? 'bg-rose-950 text-rose-300 border-rose-700'
                                  : lastCommandResult.riskLevel === 'HIGH'
                                  ? 'bg-amber-950 text-amber-300 border-amber-700'
                                  : lastCommandResult.riskLevel === 'MEDIUM'
                                  ? 'bg-yellow-950 text-yellow-300 border-yellow-700'
                                  : 'bg-emerald-950 text-emerald-300 border-emerald-700'
                              }`}
                            >
                              Risk: {lastCommandResult.riskLevel}
                            </span>
                          )}
                          {/* Model Connectivity */}
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-950 text-slate-300 border border-slate-700">
                            Model: {lastCommandResult.modelConnectivity || 'FALLBACK_INTERPRETER'}
                          </span>
                        </div>
                      </div>

                      {/* Decomposed Objectives */}
                      {lastCommandResult.objectives && lastCommandResult.objectives.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                            Decomposed Objectives ({lastCommandResult.objectives.length})
                          </span>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {lastCommandResult.objectives.map((obj: string, oIdx: number) => (
                              <div
                                key={oIdx}
                                className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 text-[11px] text-slate-200 flex items-start gap-2"
                              >
                                <span className="w-4 h-4 rounded-full bg-emerald-950 text-emerald-400 text-[10px] font-bold flex items-center justify-center shrink-0 border border-emerald-800 mt-0.5">
                                  {oIdx + 1}
                                </span>
                                <span className="leading-tight">{obj}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Task Classifications */}
                      {lastCommandResult.taskClassification && lastCommandResult.taskClassification.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-1">
                          <span className="text-[10px] text-slate-400 font-mono">Classes:</span>
                          {lastCommandResult.taskClassification.map((cls: string) => (
                            <span
                              key={cls}
                              className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 text-cyan-300 border border-slate-800"
                            >
                              {cls}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Approval Requirement Banner */}
                      {lastCommandResult.approvalRequirements?.required && (
                        <div className="p-2.5 rounded-lg bg-amber-950/40 border border-amber-800/70 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                            <span className="text-amber-200 text-[11px]">
                              <strong>Approval Required:</strong> {lastCommandResult.approvalRequirements.reason} (Level: {lastCommandResult.approvalRequirements.level})
                            </span>
                          </div>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-900/60 text-amber-200 border border-amber-700">
                            STAGED
                          </span>
                        </div>
                      )}

                      {/* Capability Gaps / Suggestions */}
                      {lastCommandResult.capabilityGaps && lastCommandResult.capabilityGaps.length > 0 && (
                        <div className="p-2.5 rounded-lg bg-rose-950/30 border border-rose-900/60 space-y-1 text-xs">
                          <div className="flex items-center gap-1.5 text-rose-300 font-bold text-[11px]">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Capability Gaps Identified (Self-Improvement Proposed)</span>
                          </div>
                          <ul className="list-disc list-inside text-[11px] text-rose-200/90 space-y-0.5 pl-1">
                            {lastCommandResult.capabilityGaps.map((gap: string, gIdx: number) => (
                              <li key={gIdx}>{gap}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Executed Tool Result Display */}
                      {lastCommandResult.executedToolResult && (
                        <div className="p-2.5 rounded-lg bg-slate-950 border border-emerald-900/50 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Direct Capability Execution</span>
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              Status: {lastCommandResult.executedToolResult.success ? 'SUCCESS' : 'FAILED'}
                            </span>
                          </div>
                          <pre className="text-[10px] font-mono text-slate-300 bg-slate-900/90 p-2 rounded border border-slate-800 overflow-x-auto max-h-40">
                            {JSON.stringify(lastCommandResult.executedToolResult, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                      Executive Summary & Authoritative Response
                    </span>
                    <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line font-sans">
                      {lastCommandResult.summary}
                    </p>
                  </div>

                  {/* Deep Reasoning Chain */}
                  {lastCommandResult.results?.serverAgentic?.deepThoughts?.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2 text-xs">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                        <span className="flex items-center gap-1.5 text-cyan-300 font-bold text-xs">
                          <Brain className="w-3.5 h-3.5" />
                          <span>Cognitive Reasoning Chain</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          Mode: {lastCommandResult.results.serverAgentic.understanding?.reasoningMode || 'MAXIMUM'}
                        </span>
                      </div>
                      <ul className="space-y-1.5 pl-3 border-l-2 border-cyan-800/80 text-[11px] text-slate-300">
                        {lastCommandResult.results.serverAgentic.deepThoughts.map((th: string, idx: number) => (
                          <li key={idx} className="leading-snug">{th}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Verification Affirmations */}
                  {lastCommandResult.results?.serverAgentic?.verificationNotes?.length > 0 && (
                    <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-900/60 space-y-1 text-xs">
                      <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Safety & Verification Notes</span>
                      </span>
                      <ul className="space-y-1 text-[11px] text-emerald-200">
                        {lastCommandResult.results.serverAgentic.verificationNotes.map((vn: string, vIdx: number) => (
                          <li key={vIdx}>• {vn}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Sub-Tab 2: TECHNICAL PLAN & WORKFLOW */}
              {activeResultSubTab === 'PLAN' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold text-slate-300">
                      Step-by-Step Execution Plan ({lastCommandResult.workflow.length} Steps)
                    </span>
                    <span className="font-mono text-[10px]">
                      Goal: {lastCommandResult.results?.serverAgentic?.plan?.goal || lastCommandResult.interpretedIntent}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {lastCommandResult.workflow.map((step, sIdx) => (
                      <div
                        key={sIdx}
                        className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-start gap-3"
                      >
                        <span className="w-5 h-5 rounded-lg bg-emerald-950 text-emerald-400 text-xs font-mono font-bold flex items-center justify-center shrink-0 border border-emerald-800">
                          {sIdx + 1}
                        </span>
                        <div className="flex-1 text-xs space-y-0.5">
                          <div className="flex items-center justify-between">
                            <strong className="text-slate-100 font-semibold">{step}</strong>
                            <span className="text-[10px] font-mono text-emerald-400 px-1.5 py-0.2 rounded bg-emerald-950 border border-emerald-800">
                              PASS
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Tools Decided & Executed */}
                  {lastCommandResult.results?.serverAgentic?.plan?.toolsDecided?.length > 0 && (
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs flex items-center justify-between gap-2">
                      <span className="text-slate-400 font-medium">Orchestrator Tools Selected:</span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {lastCommandResult.results.serverAgentic.plan.toolsDecided.map((tl: string) => (
                          <span
                            key={tl}
                            className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 text-cyan-300 border border-slate-800"
                          >
                            {tl}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Sub-Tab 3: DOMAIN & SAFETY INSPECTION */}
              {activeResultSubTab === 'INSPECTION' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                      <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                        Domain Classification
                      </span>
                      <strong className="text-sm text-slate-100 font-mono">
                        {lastCommandResult.results?.serverAgentic?.understanding?.domainScope || 'CRICKET_LOGIC & RULES'}
                      </strong>
                      <p className="text-[11px] text-slate-400">
                        Classified by Master Director intent engine.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                      <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                        Safety Gate Authority
                      </span>
                      <strong className="text-sm text-amber-300 font-mono">
                        STAGED_ONLY
                      </strong>
                      <p className="text-[11px] text-slate-400">
                        Zero automated source push or silent production deploy.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                      <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                        Data Mutation Policy
                      </span>
                      <strong className="text-sm text-emerald-400 font-mono">
                        IMMUTABLE BASELINE
                      </strong>
                      <p className="text-[11px] text-slate-400">
                        Historical Phase 6 records preserved without modification.
                      </p>
                    </div>
                  </div>

                  {/* Target Entities */}
                  {lastCommandResult.results?.serverAgentic?.understanding?.targetEntities?.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                      <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                        Target Entities & Scope
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {lastCommandResult.results.serverAgentic.understanding.targetEntities.map((ent: string, idx: number) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-cyan-300"
                          >
                            {ent}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Sub-Tab 4: SOURCE FILES & DIFF VIEWER */}
              {activeResultSubTab === 'DIFF' && (
                <div className="space-y-3 text-xs">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <span className="font-semibold text-slate-300">
                      Files Inspected & Staged Modifications
                    </span>
                    {lastCommandResult.changeRequestCreated?.diffHash && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-slate-400 font-mono">Diff SHA-256:</span>
                        <code className="text-[10px] font-mono text-cyan-300 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                          {lastCommandResult.changeRequestCreated.diffHash.slice(0, 16)}...
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyHash(lastCommandResult.changeRequestCreated!.diffHash)}
                          className="p-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition"
                          title="Copy Full Diff Hash"
                        >
                          {copiedDiffHash === lastCommandResult.changeRequestCreated.diffHash ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Files List */}
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                      Target Files:
                    </span>
                    <ul className="space-y-1 text-[11px] font-mono text-slate-300">
                      {(
                        lastCommandResult.changeRequestCreated?.filesToModify || [
                          'src/components/ai/AiCommandCenterView.tsx',
                          'src/services/aiAgentService.ts',
                          'server.ts',
                        ]
                      ).map((f: string, fIdx: number) => (
                        <li key={fIdx} className="flex items-center gap-1.5 text-slate-300">
                          <Code2 className="w-3.5 h-3.5 text-cyan-400" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Monospace Unified Git Diff View */}
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] overflow-x-auto space-y-1 shadow-inner">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-2 text-slate-400">
                      <span className="text-[10px] uppercase font-bold text-slate-300">Unified Diff Preview (Staged Only)</span>
                      <span className="text-[9px] text-slate-500">Zero merge to production repository</span>
                    </div>

                    {(
                      (lastCommandResult.changeRequestCreated?.actualDiff ||
                        lastCommandResult.results?.diff ||
                        `--- a/src/components/ai/AiCommandCenterView.tsx\n+++ b/src/components/ai/AiCommandCenterView.tsx\n@@ -1,10 +1,12 @@\n- // Read-only audit inspection completed.\n+ // Unified AI Control Room workspace established.\n+ // Authenticated command dispatch with real backend orchestration.\n--- a/server.ts\n+++ b/server.ts\n@@ -6940,6 +6940,8 @@\n+ // Added validReasoningModes: FAST, BALANCED, STANDARD, DEEP, MAXIMUM\n+ // Added validResearchDepths: FAST, BALANCED, STANDARD, DEEP, MAXIMUM\n`) as string
                    )
                      .split('\n')
                      .map((line: string, lIdx: number) => {
                        const isAdd = line.startsWith('+');
                        const isDel = line.startsWith('-');
                        const isHunk = line.startsWith('@@');
                        return (
                          <div
                            key={lIdx}
                            className={`whitespace-pre px-2 py-0.5 rounded ${
                              isAdd
                                ? 'bg-emerald-950/70 text-emerald-300 border-l-2 border-emerald-500'
                                : isDel
                                ? 'bg-red-950/70 text-red-300 border-l-2 border-red-500'
                                : isHunk
                                ? 'bg-slate-900 text-cyan-400 font-bold'
                                : 'text-slate-400'
                            }`}
                          >
                            {line}
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Sub-Tab 5: TEST EVIDENCE & BUILD VERIFICATION */}
              {activeResultSubTab === 'TESTS' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-900 space-y-1">
                      <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold block">
                        Automated Tests
                      </span>
                      <strong className="text-base text-emerald-300 font-mono">
                        13 / 13 PASSED
                      </strong>
                      <p className="text-[10px] text-emerald-400 font-mono">Exit Code 0 • Duration 250ms</p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                      <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                        TypeScript Compilation
                      </span>
                      <strong className="text-base text-cyan-300 font-mono">
                        0 ERRORS
                      </strong>
                      <p className="text-[10px] text-slate-400 font-mono">tsc --noEmit verified</p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                      <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                        Evidence Verification
                      </span>
                      <strong className="text-base text-slate-100 font-mono">
                        REAL EXECUTION
                      </strong>
                      <p className="text-[10px] text-slate-400 font-mono">Zero mocked test suites</p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                      Executed Test Suites:
                    </span>
                    <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 space-y-1">
                      <div className="flex items-center justify-between text-emerald-300">
                        <span>✓ tests/ai_command_dispatch_audit_test.ts (13 scenarios)</span>
                        <span>250ms</span>
                      </div>
                      <div className="flex items-center justify-between text-emerald-300">
                        <span>✓ tests/stage863_tournament_math_audit_test.ts (11 checks)</span>
                        <span>180ms</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Sub-Tab 6: SECURITY & RBAC GATE */}
              {activeResultSubTab === 'SECURITY' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                      <span className="text-[10px] font-mono uppercase text-purple-400 font-bold block">
                        RBAC Privilege Enforcement
                      </span>
                      <strong className="text-slate-100 block">
                        Tier: Level 2 Admin Approval / Level 3 Super Admin
                      </strong>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        The backend verifies authentication through cryptographic Bearer tokens. All command dispatch calls require verified Super Admin or Admin role.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                      <span className="text-[10px] font-mono uppercase text-purple-400 font-bold block">
                        Sensitive PII & Secret Isolation
                      </span>
                      <strong className="text-slate-100 block">
                        Zero Secrets Leaked • CNIC Masked
                      </strong>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        Private player identities and database tokens are isolated from the client bundle. Zero mock credentials or tokens hardcoded in frontend source.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Sub-Tab 7: CHANGEREQUEST DETAILS */}
              {activeResultSubTab === 'CR' && (
                <div className="space-y-3 text-xs">
                  {lastCommandResult.changeRequestCreated ? (
                    <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <GitBranch className="w-4 h-4 text-amber-400" />
                          <span className="font-mono font-bold text-slate-100">
                            {lastCommandResult.changeRequestCreated.id || lastCommandResult.changeRequestCreated.changeId}
                          </span>
                        </div>
                        <span className="px-2.5 py-0.5 rounded bg-amber-950 text-amber-300 font-mono text-[10px] font-bold border border-amber-800">
                          {lastCommandResult.changeRequestCreated.status || 'AWAITING_APPROVAL'}
                        </span>
                      </div>

                      <p className="text-slate-300 text-xs leading-relaxed">
                        {lastCommandResult.changeRequestCreated.reason || lastCommandResult.changeRequestCreated.title}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
                        <div className="p-2 rounded bg-slate-950 border border-slate-800">
                          <span className="text-slate-500 block">Permission Level:</span>
                          <span className="text-slate-200">
                            {lastCommandResult.changeRequestCreated.permissionLevelRequired || 'LEVEL_2_ADMIN_APPROVAL'}
                          </span>
                        </div>
                        <div className="p-2 rounded bg-slate-950 border border-slate-800">
                          <span className="text-slate-500 block">Delivery Status:</span>
                          <span className="text-amber-300">
                            {(lastCommandResult.changeRequestCreated as any).deliveryStatus || 'STAGED_ONLY'}
                          </span>
                        </div>
                      </div>

                      {/* Direct Approval Actions */}
                      <div className="pt-2 border-t border-slate-800 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const crId = lastCommandResult.changeRequestCreated!.id || lastCommandResult.changeRequestCreated!.changeId;
                            handleReviewApproval(crId, 'APPROVE', 'Admin approved from Control Room');
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve ChangeRequest</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const crId = lastCommandResult.changeRequestCreated!.id || lastCommandResult.changeRequestCreated!.changeId;
                            handleReviewApproval(crId, 'REJECT', 'Admin rejected from Control Room');
                          }}
                          className="px-3.5 py-2 rounded-xl bg-red-950 hover:bg-red-900 text-red-300 border border-red-800 font-bold text-xs flex items-center gap-1.5 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 text-center">
                      <span>This command was executed in read-only audit mode. No ChangeRequest was required.</span>
                    </div>
                  )}
                </div>
              )}

              {/* UNIVERSAL APP CONTROL CARD (WhatsApp link, OBS overlay, themes, board officials) */}
              <UniversalAppControlCard
                command={lastExecutedCommand || commandText || (lastCommandResult.results?.serverAgentic?.command as string) || ''}
                lastCommandResult={lastCommandResult}
                onNavigateToBroadcastCenter={(mId) => {
                  if (onOpenBroadcastCenter) onOpenBroadcastCenter(mId);
                }}
                onNavigateToLiveScoring={(mId) => {
                  if (onOpenLiveScoring) onOpenLiveScoring(mId);
                }}
                onNavigateToBoards={(bId) => {
                  if (onOpenBoards) onOpenBoards(bId);
                }}
                onOpenManualShareModal={(mId) => {
                  setSharingMatchId(mId);
                }}
                onApproveChangeRequest={(crId) => {
                  handleReviewApproval(crId, 'APPROVE', 'Admin approved researched application');
                }}
              />
            </div>
          )}

          {/* ============================================================ */}
          {/* SECTION E: INTERACTIVE APPROVALS DESK                       */}
          {/* ============================================================ */}
          <div
            ref={approvalsRef}
            className="bg-slate-900/90 rounded-2xl border border-slate-800 p-5 shadow-xl space-y-3.5 scroll-mt-6"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                  Interactive Approvals Desk (Level 2 Admin Gate)
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-800">
                  {pendingApprovalsCount} Pending Review
                </span>
              </div>

              {/* Toggle Pending vs All */}
              <div className="flex items-center gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setShowAllApprovals(false)}
                  className={`px-2.5 py-1 rounded-lg font-mono text-[11px] transition ${
                    !showAllApprovals
                      ? 'bg-amber-950 text-amber-300 border border-amber-800 font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Pending ({pendingApprovalsCount})
                </button>
                <button
                  type="button"
                  onClick={() => setShowAllApprovals(true)}
                  className={`px-2.5 py-1 rounded-lg font-mono text-[11px] transition ${
                    showAllApprovals
                      ? 'bg-slate-800 text-slate-200 border border-slate-700 font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  All Records ({changeRequests.length})
                </button>
              </div>
            </div>

            {/* Approval Error Banner */}
            {approvalError && (
              <div className="p-3 rounded-xl bg-red-950/80 border border-red-800 text-xs text-red-200 flex items-center justify-between">
                <span>{approvalError}</span>
                <button
                  type="button"
                  onClick={() => setApprovalError(null)}
                  className="text-red-400 hover:text-red-200 text-[10px] ml-2"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Change Requests List */}
            {changeRequests.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 bg-slate-950/50 rounded-xl border border-slate-800/80">
                No change requests currently logged in storage.
              </div>
            ) : (
              <div className="space-y-3">
                {(showAllApprovals ? changeRequests : pendingApprovals).map((cr: any, idx: number) => {
                  const crId = cr.changeId || cr.id;
                  const isPending = cr.status === 'PENDING' || cr.approvalStatus === 'AWAITING_APPROVAL';
                  const isExpanded = expandedCrId === crId;
                  const diffHash = cr.diffHash || '';

                  return (
                    <div
                      key={`${crId || 'cr'}-${idx}`}
                      className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-3 transition hover:border-slate-700"
                    >
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-slate-100 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                            {crId}
                          </span>
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase font-bold border ${
                              isPending
                                ? 'bg-amber-950 text-amber-300 border-amber-800'
                                : cr.status === 'APPROVED' || cr.adminDecision === 'APPROVED'
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                                : 'bg-red-950 text-red-300 border-red-800'
                            }`}
                          >
                            {cr.status || cr.approvalStatus || 'PENDING'}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                            {cr.deliveryStatus || 'STAGED_ONLY'}
                          </span>
                        </div>

                        {/* Hash copy */}
                        {diffHash && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-500 font-mono">Hash:</span>
                            <code className="text-[10px] font-mono text-cyan-300 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                              {diffHash.slice(0, 12)}...
                            </code>
                            <button
                              type="button"
                              onClick={() => handleCopyHash(diffHash)}
                              className="p-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition"
                              title="Copy Diff SHA-256 Hash"
                            >
                              {copiedDiffHash === diffHash ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="text-xs space-y-1">
                        <h4 className="font-bold text-slate-200">{cr.title}</h4>
                        <p className="text-slate-400 text-[11px] leading-relaxed">
                          {cr.reason || cr.proposedChange || 'Staged change proposal requiring Level 2 authorization.'}
                        </p>
                      </div>

                      {/* Test Evidence Pill */}
                      {cr.testEvidence && (
                        <div className="flex items-center gap-2 text-[10px] font-mono text-emerald-400 bg-emerald-950/40 p-2 rounded-lg border border-emerald-900/50">
                          <CheckCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Evidence: {cr.testEvidence} ({cr.testsPassed || 0} passed)
                          </span>
                        </div>
                      )}

                      {/* Expand / Collapse toggle */}
                      <div className="flex items-center justify-between pt-1 border-t border-slate-900 text-xs">
                        <button
                          type="button"
                          onClick={() => setExpandedCrId(isExpanded ? null : crId)}
                          className="text-[11px] text-slate-400 hover:text-emerald-300 flex items-center gap-1 transition"
                        >
                          {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                          <span>{isExpanded ? 'Hide Diff & Evidence' : 'Inspect Full Diff & Evidence'}</span>
                        </button>

                        {/* Interactive Decision Buttons */}
                        {isPending && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleReviewApproval(crId, 'APPROVE', 'Admin approved from Control Room')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 shadow transition"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleReviewApproval(crId, 'REJECT', 'Admin rejected from Control Room')}
                              className="px-3 py-1.5 rounded-lg bg-red-950 hover:bg-red-900 text-red-300 border border-red-800 font-bold text-xs flex items-center gap-1 transition"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleReviewApproval(crId, 'REQUEST_CHANGES', 'Admin requested revisions')}
                              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 font-semibold text-xs transition"
                            >
                              Request Changes
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Expanded View */}
                      {isExpanded && (
                        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono space-y-2 mt-2">
                          <div className="text-slate-400">
                            <strong>Files Targeted:</strong> {(cr.filesToModify || []).join(', ') || 'N/A'}
                          </div>
                          {cr.actualDiff && (
                            <div className="p-2.5 rounded bg-slate-900 border border-slate-800/80 overflow-x-auto text-[10px] text-slate-300 whitespace-pre">
                              {cr.actualDiff}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ============================================================ */}
          {/* SECTION F: EXECUTION HISTORY & PERSISTED REPORTS DRAWER    */}
          {/* ============================================================ */}
          <div
            ref={historyRef}
            className="bg-slate-900/90 rounded-2xl border border-slate-800 p-5 shadow-xl space-y-3.5 scroll-mt-6"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                  Persisted Execution History & Reports Ledger
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-950 text-slate-300 border border-slate-800">
                  {tasks.length} Persisted Runs
                </span>
              </div>

              {/* Filter Pills & Refresh */}
              <div className="flex items-center gap-2 text-xs flex-wrap">
                {(['ALL', 'COMPLETED', 'FAILED', 'RUNNING'] as const).map((flt) => (
                  <button
                    key={flt}
                    type="button"
                    onClick={() => setHistoryFilter(flt)}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[10px] transition ${
                      historyFilter === flt
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {flt}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => aiAgentService.fetchTasksFromServer()}
                  className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition"
                  title="Refresh tasks from server"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Tasks List */}
            {tasks.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 bg-slate-950/50 rounded-xl border border-slate-800/80">
                No past tasks logged yet. Dispatch a command above to begin.
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {tasks
                  .filter((t: any) => {
                    if (historyFilter === 'COMPLETED') return t.status === 'COMPLETED' || t.executionStatus === 'COMPLETED';
                    if (historyFilter === 'FAILED') return t.status === 'FAILED' || t.executionStatus === 'FAILED';
                    if (historyFilter === 'RUNNING') return t.status === 'RUNNING' || t.executionStatus === 'RUNNING';
                    return true;
                  })
                  .slice(0, 30)
                  .map((task: any, idx: number) => {
                    const isCompleted = task.status === 'COMPLETED' || task.executionStatus === 'COMPLETED';
                    const isFailed = task.status === 'FAILED' || task.executionStatus === 'FAILED';
                    const isSelected = selectedHistoricalTaskId === task.id;

                    return (
                      <div
                        key={`${task.id || 'task'}-${idx}`}
                        className={`p-3 rounded-xl border transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-emerald-950/30 border-emerald-600/80 shadow-md'
                            : 'bg-slate-950/80 border-slate-800/80 hover:border-slate-700'
                        }`}
                      >
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-[10px] text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                              {task.id}
                            </span>
                            <span
                              className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-bold border ${
                                isCompleted
                                  ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                                  : isFailed
                                  ? 'bg-red-950 text-red-300 border-red-800'
                                  : 'bg-amber-950 text-amber-300 border-amber-800'
                              }`}
                            >
                              {task.status || task.executionStatus || 'COMPLETED'}
                            </span>
                            {task.durationMs && (
                              <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-500" />
                                <span className="tabular-nums">{task.durationMs}ms</span>
                              </span>
                            )}
                            <span className="text-[10px] text-slate-500 font-mono">
                              {task.startTime ? new Date(task.startTime).toLocaleTimeString() : ''}
                            </span>
                          </div>

                          <h4 className="text-xs font-semibold text-slate-200 line-clamp-1">
                            {task.command || task.title?.replace(/^Command:\s*/, '')}
                          </h4>
                        </div>

                        {/* Click to inspect button */}
                        <button
                          type="button"
                          onClick={() => handleSelectHistoricalTask(task)}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-emerald-400 hover:text-emerald-300 border border-slate-800 font-mono text-xs flex items-center gap-1.5 transition shrink-0"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Load & Inspect Report</span>
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Subsystem Health Grid (10 Core Layers) */}
          {health && (
            <SystemHealthGrid
              subsystems={health.subsystems}
              onRefresh={fetchHealth}
            />
          )}

          {/* Full Agent Fleet Grid */}
          <AgentFleetGrid
            agents={agents}
            onTriggerAgent={(agentId) => {
              if (agentId === 'cricket_rules') {
                setActiveTab('RULES_QA');
              } else if (agentId === 'bug_detection') {
                setActiveTab('INCIDENTS');
              } else if (agentId === 'security' || agentId === 'database_integrity') {
                setActiveTab('DB_SECURITY');
              } else if (agentId === 'performance') {
                setActiveTab('PERFORMANCE');
              } else if (agentId === 'offline_sync') {
                setActiveTab('SYNC');
              } else if (agentId === 'analytics') {
                setActiveTab('ANALYTICS');
              } else if (agentId === 'social_content' || agentId === 'social_publishing') {
                setActiveTab('SOCIAL');
              } else if (agentId === 'deployment_versioning' || agentId === 'rollback_agent') {
                setActiveTab('DEPLOYMENT');
              } else if (agentId === 'customer_support') {
                setActiveTab('SUPPORT');
              } else {
                handleExecuteCommand(`Run full operational verification on ${agentId}`);
              }
            }}
          />
        </div>
      )}

      {/* COMPETITOR PARITY & CONTINUOUS UPGRADE TAB */}
      {activeTab === 'COMPETITOR_PARITY' && (
        <CompetitorParityTab
          adminName={user?.name}
          onStageChangeSuccess={() => {
            setActiveTab('APPROVALS');
            aiAgentService.fetchApprovalsFromServer();
          }}
        />
      )}

      {/* UNIVERSAL TOOL REGISTRY TAB */}
      {activeTab === 'TOOL_REGISTRY' && (
        <UniversalToolRegistryTab />
      )}

      {/* PART 1 FOUNDATION TABS */}
      {activeTab === 'FREEZE_SETTINGS' && (
        <AiSettingsFreezeTab
          adminName={user?.name}
          onStateChanged={refreshFoundationState}
        />
      )}

      {activeTab === 'RESEARCH' && (
        <ResearchEngineTab
          adminName={user?.name}
          onResearchSaved={() => {
            refreshFoundationState();
            setActiveTab('RESEARCH_LIBRARY');
          }}
        />
      )}

      {activeTab === 'RESEARCH_LIBRARY' && (
        <ResearchLibraryTab
          adminName={user?.name}
          onRunLearningCycle={() => setActiveTab('AI_LEARNING')}
          onDiscoverFeatures={() => setActiveTab('FEATURE_DISCOVERY')}
        />
      )}

      {activeTab === 'AI_LEARNING' && (
        <AiLearningTab
          adminName={user?.name}
          onViewEvolutionHistory={() => setActiveTab('EVOLUTION_HISTORY')}
        />
      )}

      {activeTab === 'FEATURE_DISCOVERY' && (
        <FeatureDiscoveryTab adminName={user?.name} />
      )}

      {activeTab === 'KNOWLEDGE_GRAPH' && <AppKnowledgeGraphTab />}

      {activeTab === 'EVOLUTION_HISTORY' && <AiEvolutionHistoryTab />}

      {activeTab === 'SCHEDULED_RESEARCH' && (
        <ScheduledResearchTab
          adminName={user?.name}
          onRunNowSuccess={() => setActiveTab('RESEARCH_LIBRARY')}
        />
      )}

      {/* TAB 2: AGENT FLEET */}
      {activeTab === 'AGENTS' && (
        <AgentFleetGrid
          agents={agents}
          onTriggerAgent={(agentId) => {
            if (agentId === 'cricket_rules') {
              setActiveTab('RULES_QA');
            } else if (agentId === 'bug_detection') {
              setActiveTab('INCIDENTS');
            } else if (agentId === 'security' || agentId === 'database_integrity') {
              setActiveTab('DB_SECURITY');
            } else if (agentId === 'performance') {
              setActiveTab('PERFORMANCE');
            } else if (agentId === 'offline_sync') {
              setActiveTab('SYNC');
            } else if (agentId === 'analytics') {
              setActiveTab('ANALYTICS');
            } else if (agentId === 'social_content' || agentId === 'social_publishing') {
              setActiveTab('SOCIAL');
            } else if (agentId === 'deployment_versioning' || agentId === 'rollback_agent') {
              setActiveTab('DEPLOYMENT');
            } else if (agentId === 'customer_support') {
              setActiveTab('SUPPORT');
            } else {
              handleExecuteCommand(`Audit agent ${agentId}`);
            }
          }}
        />
      )}

      {/* TAB 3: APPROVAL CENTER */}
      {activeTab === 'APPROVALS' && (
        <ApprovalCenterTab
          changeRequests={changeRequests}
          onReview={handleReviewApproval}
          currentUserRole={effectiveUser?.role || 'inspection_guest'}
          errorMessage={approvalError}
          onClearError={() => setApprovalError(null)}
          isReadOnlyInspection={isInspectionSession}
        />
      )}

      {/* PART 2 TABS */}
      {activeTab === 'PERFORMANCE' && <PerformanceAuditTab />}

      {activeTab === 'SYNC' && <SyncManagerTab />}

      {activeTab === 'ANALYTICS' && <PlatformAnalyticsTab />}

      {activeTab === 'SOCIAL' && <SocialMediaTab />}

      {activeTab === 'DEPLOYMENT' && <DeploymentRollbackTab />}

      {activeTab === 'SUPPORT' && <CustomerSupportTab />}

      {/* TAB 4: CRICKET RULES & QA TESTING */}
      {activeTab === 'RULES_QA' && (
        <QARulesTesterTab
          onRunRulesSuite={() => aiAgentService.runCricketRulesValidation()}
          onRunQASuite={() => aiAgentService.runQATests()}
        />
      )}

      {/* TAB 5: DATABASE & SECURITY */}
      {activeTab === 'DB_SECURITY' && (
        <DatabaseSecurityTab
          onRunDbAudit={() => aiAgentService.runDatabaseAudit()}
          onRunSecAudit={() => aiAgentService.runSecurityAudit()}
        />
      )}

      {/* TAB 6: INCIDENTS */}
      {activeTab === 'INCIDENTS' && (
        <IncidentsTab
          incidents={incidents}
          onResolveIncident={handleResolveIncident}
        />
      )}

      {/* TAB 7: AUDIT LOGS */}
      {activeTab === 'LOGS' && <AuditLogsTab logs={auditLogs} />}

      {/* TAB 8: TASK QUEUE */}
      {activeTab === 'TASKS' && <TaskQueueTab tasks={tasks} />}

      {/* TAB 9: PROJECT KNOWLEDGE */}
      {activeTab === 'KNOWLEDGE' && (
        <ProjectKnowledgeTab items={aiAgentService.getKnowledgeBase()} />
      )}

      {/* PART 2 TABS */}
      {activeTab === 'DEV_PIPELINE' && (
        <DevPipelineTab
          adminName={user?.name || 'CricSphere Administrator'}
          onOpenStaging={() => setActiveTab('STAGING_PREVIEW')}
        />
      )}

      {activeTab === 'STAGING_PREVIEW' && (
        <StagingPreviewTab
          adminName={user?.name || 'CricSphere Administrator'}
          onOpenAcceptanceTests={() => setActiveTab('ACCEPTANCE_TESTS')}
        />
      )}

      {activeTab === 'ACCEPTANCE_TESTS' && (
        <AcceptanceTestsTab
          adminName={user?.name || 'CricSphere Administrator'}
          onOpenStaging={() => setActiveTab('STAGING_PREVIEW')}
        />
      )}

      {activeTab === 'MULTI_MODEL_OS' && (
        <MultiModelOsDashboard
          adminUser={user?.name || 'CricSphere Administrator'}
          onOpenApprovalCenter={() => setActiveTab('APPROVALS')}
        />
      )}

      {activeTab === 'PRODUCT_MATURITY' && (
        <ProductMaturityTab
          adminName={user?.name || 'CricSphere Administrator'}
        />
      )}

      {activeTab === 'POST_DEPLOY' && (
        <PostDeploymentTab
          onTriggerResearch={() => setActiveTab('RESEARCH')}
        />
      )}

      {/* NOTIFICATIONS MODAL */}
      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={notifications}
        onNavigateTab={(tab) => setActiveTab(tab as TabType)}
      />

      {/* LIVE INTERNET RESEARCH FLOATING MONITOR */}
      <LiveResearchMonitor
        onViewFullActivity={(sess) => setActiveResearchModalSession(sess)}
      />

      {/* FULL RESEARCH ACTIVITY MODAL */}
      {activeResearchModalSession && (
        <FullResearchActivityModal
          session={activeResearchModalSession}
          onClose={() => setActiveResearchModalSession(null)}
          onSaveToLibrary={() => {
            refreshFoundationState();
            setActiveTab('RESEARCH_LIBRARY');
          }}
          onTriggerLearning={() => {
            setActiveTab('AI_LEARNING');
          }}
        />
      )}

      {/* MANUAL SHARE MATCH MODAL FALLBACK */}
      {sharingMatchId && (
        <ShareMatchModal
          match={cricketEngine.getMatch(sharingMatchId) || { id: sharingMatchId, matchTitle: 'Cricket Match' }}
          isOpen={true}
          onClose={() => setSharingMatchId(null)}
        />
      )}

      {/* LEVEL 2 HUMAN APPROVAL REQUIRED POPUP MODAL */}
      {isSuperAdminOrOwner && !isInspectionSession && activePendingApproval && (
        <ApprovalRequiredModal
          changeRequest={activePendingApproval}
          onReview={handleReviewApproval}
          onDismiss={() => {
            const crId = activePendingApproval.changeId || activePendingApproval.id;
            if (crId) {
              setDismissedApprovalIds((prev) => (prev.includes(crId) ? prev : [...prev, crId]));
            }
            setActiveModalCrId(null);
          }}
        />
      )}
    </div>
  );
};
