import React, { useState, useEffect } from 'react';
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
import {
  Terminal,
  Bot,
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
} from 'lucide-react';

interface AiCommandCenterViewProps {
  user: UserAccount | null;
  onBackToDashboard: () => void;
  onOpenLiveScoring?: (matchId?: string) => void;
  onOpenTournaments?: () => void;
  onOpenBroadcastCenter?: (matchId?: string) => void;
  onOpenBoards?: (boardId?: string) => void;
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
  const [adminLoginEmail, setAdminLoginEmail] = useState('');
  const [adminLoginPassword, setAdminLoginPassword] = useState('');
  const [adminLoginLoading, setAdminLoginLoading] = useState(false);
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);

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

  const isSuperAdminOrOwner =
    !!authToken &&
    (effectiveUser?.role === 'super_admin' ||
      effectiveUser?.role === 'admin' ||
      effectiveUser?.id === 'usr_cricsphere_admin' ||
      effectiveUser?.email?.toLowerCase() === 'admin@cricsphere.com');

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
      setAdminLoginError(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setAdminLoginLoading(false);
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
          name: effectiveUser?.name || 'CricSphere Administrator',
          role: effectiveUser?.role || 'super_admin',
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

  // ACCESS DENIED VIEW IF NOT SUPER ADMIN / OWNER
  if (!isSuperAdminOrOwner) {
    const isForbiddenRole = !!authToken && !isSuperAdminOrOwner;

    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="p-8 rounded-3xl bg-slate-900 border border-red-900/40 shadow-2xl space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-red-950/60 border border-red-800/60 text-red-400 flex items-center justify-center mx-auto shadow-inner">
            <Lock className="w-8 h-8" />
          </div>

          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-red-400 px-2 py-0.5 rounded bg-red-950/80 border border-red-800">
              {isForbiddenRole ? 'HTTP 403 Forbidden • Super Admin Required' : 'HTTP 401 Unauthorized • Level 3 Protected'}
            </span>
            <h2 className="text-lg font-black text-slate-100 mt-2">
              CRICSPHERE AI COMMAND CENTER
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
              {isForbiddenRole
                ? `Access Denied: Your current account (${effectiveUser?.email || effectiveUser?.name}, role: ${effectiveUser?.role || 'user'}) lacks administrator privileges. Please sign in with a verified Super Admin account.`
                : 'Authentication required. This interface is restricted to authorized platform administrators. Please authenticate with elevated credentials.'}
            </p>
          </div>

          {adminLoginError && (
            <div className="p-3 rounded-xl bg-red-950/80 border border-red-800 text-xs text-red-300 text-left">
              {adminLoginError}
            </div>
          )}

          {/* Genuine Admin Authentication Form */}
          <form onSubmit={handleAdminLogin} className="space-y-3 pt-2 text-left">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Admin Email / Identifier
              </label>
              <input
                type="text"
                value={adminLoginEmail}
                onChange={(e) => setAdminLoginEmail(e.target.value)}
                placeholder="admin@cricsphere.com"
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

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
              <button
                type="submit"
                disabled={adminLoginLoading || !adminLoginEmail.trim() || !adminLoginPassword}
                className="w-full sm:w-auto flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition"
              >
                <UserCheck className="w-4 h-4" />
                <span>{adminLoginLoading ? 'Verifying Session...' : 'Log In as Administrator'}</span>
              </button>

              {onRequireAuth && (
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition"
                >
                  Open Sign-In Dialog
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
              <span className="text-[10px] font-bold text-amber-400 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> SUPER ADMIN ACCESS
              </span>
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

      {/* TAB 1: OVERVIEW & CENTRAL COMMAND INTERFACE */}
      {activeTab === 'OVERVIEW' && (
        <div className="space-y-4">
          {/* ASK CRICSPHERE AI - Command Box */}
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                  Agentic AI Command Console (Master Orchestrator)
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-400 font-mono">
                  Agentic OS v3.0 •
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono">
                  Max Intelligence
                </span>
              </div>
            </div>

            {/* Agentic Reasoning Mode & Research Depth Badges */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400 font-medium">Reasoning Mode:</span>
                {(['FAST', 'BALANCED', 'DEEP', 'MAXIMUM'] as const).map((mode) => {
                  const currentMode = aiCommandCenterService.getAdminAiSettings().reasoningMode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        aiCommandCenterService.updateAdminAiSettings({ reasoningMode: mode });
                        setToastNotification(`Switched Reasoning Mode to ${mode}`);
                      }}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-lg border transition ${
                        currentMode === mode
                          ? 'bg-cyan-950 border-cyan-500 text-cyan-300 font-bold shadow'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400 font-medium">Research Depth:</span>
                {(['FAST', 'BALANCED', 'DEEP', 'MAXIMUM'] as const).map((depth) => {
                  const currentDepth = aiCommandCenterService.getAdminAiSettings().researchDepth;
                  return (
                    <button
                      key={depth}
                      type="button"
                      onClick={() => {
                        aiCommandCenterService.updateAdminAiSettings({ researchDepth: depth });
                        setToastNotification(`Switched Research Depth to ${depth}`);
                      }}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-lg border transition ${
                        currentDepth === depth
                          ? 'bg-emerald-950 border-emerald-500 text-emerald-300 font-bold shadow'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {depth}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Input Bar with Voice Support */}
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
                      : "Ask CricSphere AI: e.g. 'Check the entire app for bugs' or 'Audit the scoring engine'..."
                  }
                  className="w-full pl-4 pr-24 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 shadow-inner"
                />

                <div className="absolute right-2 top-2 flex items-center gap-1">
                  {/* Language switch */}
                  <button
                    type="button"
                    onClick={() => setSpeechLang(speechLang === 'en-US' ? 'ur-PK' : 'en-US')}
                    className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-mono font-bold text-slate-300 hover:text-emerald-400 transition"
                    title="Toggle Speech Language"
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
                className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-950/40 transition shrink-0"
              >
                <Send className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                <span>{isProcessing ? 'Executing...' : 'Dispatch'}</span>
              </button>
            </div>

            {/* Quick Prompt Presets with Urdu/English */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-slate-400 mr-1 font-semibold">Admin Commands:</span>
              {[
                'فلاں میچ کا سکورنگ لنک وٹس ایپ پہ شئیر کرو',
                'براڈکاسٹنگ لنک شئیر کرو',
                'براڈکاسٹنگ تھیم کو تبدیل کرو',
                'فلاں بورڈ کے آفیشلز کو لائیو براڈکاسٹ میں گرافکس دکھاؤ',
                'ایپ کی Theme کو بدلو لیکن پہلے انٹرنیٹ پر ریسرچ کرو',
                'RUN FULL CRICSPHERE HEALTH CHECK',
                'Audit the scoring engine',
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

            {/* Command Execution Lifecycle Indicator */}
            {isProcessing && (
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-emerald-500/40 text-xs text-slate-200 animate-pulse flex items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-2.5">
                  <RefreshCw className="w-4 h-4 text-emerald-400 animate-spin shrink-0" />
                  <div>
                    <span className="font-bold text-emerald-300 mr-2">RUNNING:</span>
                    <span className="text-slate-300">
                      Master Director analyzing prompt, decomposing steps & executing agentic tools...
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800 shrink-0">
                  {executionStatus}
                </span>
              </div>
            )}

            {/* Prominent Error Banner */}
            {commandError && (
              <div className="p-4 rounded-2xl bg-red-950/70 border border-red-800/80 space-y-2.5 animate-in fade-in duration-200 shadow-xl text-left">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-red-300 bg-red-900/80 px-2 py-0.5 rounded border border-red-700">
                          {commandError.includes('401') || commandError.includes('Authentication')
                            ? '401 UNAUTHORIZED'
                            : commandError.includes('403') || commandError.includes('denied') || commandError.includes('Forbidden')
                            ? '403 FORBIDDEN'
                            : 'EXECUTION FAILED'}
                        </span>
                        <h4 className="text-xs font-bold text-red-100">AI Command Dispatch Error</h4>
                      </div>
                      <p className="text-xs text-red-200 mt-1 leading-relaxed">
                        {commandError}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setCommandError(null)}
                    className="text-red-400 hover:text-red-200 text-xs px-2.5 py-1 rounded bg-red-900/50 hover:bg-red-900 transition"
                  >
                    Dismiss
                  </button>
                </div>

                <div className="pt-2 border-t border-red-900/50 flex flex-wrap items-center gap-2">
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

            {/* Live Command Execution Timeline & Result */}
            {lastCommandResult && (
              <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-900/50 space-y-3 mt-3 animate-in fade-in duration-200">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-slate-100">
                      {lastCommandResult.interpretedIntent}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                      COMPLETED
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setLastCommandResult(null);
                        setExecutionStatus('IDLE');
                        if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
                          localStorage.removeItem('cricsphere_last_ai_command_result');
                        }
                      }}
                      className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 text-[10px] transition"
                      title="Clear Result"
                    >
                      Clear
                    </button>
                    {/* Read Aloud TTS button */}
                    <button
                      type="button"
                      onClick={() => toggleSpeakResponse(lastCommandResult.summary)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-emerald-400 border border-slate-800 text-xs flex items-center gap-1.5 transition"
                      title="Listen to AI voice response"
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

                    {lastCommandResult.dispatchedAgents.map((ag) => (
                      <span
                        key={ag}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-emerald-400 border border-slate-800"
                      >
                        @{ag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Workflow steps */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
                  {lastCommandResult.workflow.map((step, sIdx) => (
                    <div
                      key={sIdx}
                      className="p-2 rounded-xl bg-slate-900 border border-slate-800/80 text-slate-300 flex items-start gap-1.5"
                    >
                      <span className="w-4 h-4 rounded-full bg-emerald-950 text-emerald-400 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {sIdx + 1}
                      </span>
                      <span>{step.replace(/^Step \d+:\s*/, '')}</span>
                    </div>
                  ))}
                </div>

                {/* Scannable Summary */}
                <p className="text-xs text-slate-300 leading-relaxed font-sans bg-slate-900/50 p-3 rounded-xl border border-slate-800/60 whitespace-pre-line">
                  {lastCommandResult.summary}
                </p>

                {/* Deep Thinking & Tool Executions Preview if returned from Agentic Orchestrator */}
                {lastCommandResult.results?.serverAgentic && (
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-300 font-bold border-b border-slate-800/80 pb-1.5">
                      <span className="flex items-center gap-1.5 text-cyan-400">
                        <Brain className="w-3.5 h-3.5" />
                        <span>Agentic Cognitive Loop (Mode: {lastCommandResult.results.serverAgentic.understanding?.reasoningMode || 'MAXIMUM'})</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        Tools: {lastCommandResult.results.serverAgentic.plan?.toolsDecided?.join(', ') || 'Auto-selected'}
                      </span>
                    </div>

                    {lastCommandResult.results.serverAgentic.deepThoughts?.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[10px] font-mono uppercase text-slate-400 block font-bold">Deep Reasoning:</span>
                        <ul className="space-y-1 pl-2 border-l-2 border-cyan-800/60 text-[11px] text-slate-300">
                          {lastCommandResult.results.serverAgentic.deepThoughts.map((th: string, tIdx: number) => (
                            <li key={tIdx} className="leading-snug">{th}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {lastCommandResult.results.serverAgentic.verificationNotes?.length > 0 && (
                      <div className="pt-1.5 border-t border-slate-800/60 text-[10px] text-emerald-400 font-mono flex items-center gap-1.5">
                        <CheckCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>{lastCommandResult.results.serverAgentic.verificationNotes[0]}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* UNIVERSAL APP CONTROL CARD (Executes WhatsApp sharing, broadcast links, themes, board officials) */}
                <UniversalAppControlCard
                  command={commandText || (lastCommandResult.results?.serverAgentic?.command as string) || ''}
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

                {/* Approval Needed Callout */}
                {lastCommandResult.requiresAdminApproval && lastCommandResult.changeRequestCreated && (
                  <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/60 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="text-xs text-amber-300 font-semibold">
                        Action paused at Approval Gate: Level 2 Admin Authorization Required
                      </span>
                    </div>
                    <button
                      onClick={() => setActiveTab('APPROVALS')}
                      className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition whitespace-nowrap"
                    >
                      Open Approval Center
                    </button>
                  </div>
                )}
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

          {/* Compact Agent Fleet Preview */}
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
          currentUserRole={user?.role || 'super_admin'}
          errorMessage={approvalError}
          onClearError={() => setApprovalError(null)}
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
      {isSuperAdminOrOwner && activePendingApproval && (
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
