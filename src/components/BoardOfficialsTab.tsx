import React, { useState, useEffect } from 'react';
import { BoardOfficial, CricketBoard, UserAccount, CricketMatch } from '../types';
import { boardService } from '../services/boardService';
import { broadcastService } from '../services/broadcastService';
import { cricketEngine } from '../services/cricketEngine';
import { BoardOfficialImageResolver } from '../services/boardOfficialImageResolver';
import { CreateBoardOfficialModal } from './CreateBoardOfficialModal';
import { BoardOfficialGraphic } from './broadcast/graphics/BoardOfficialGraphics';
import { BUILTIN_BROADCAST_TEMPLATES } from '../services/broadcastTemplates';
import {
  BOARD_OFFICIAL_ROLE_OPTIONS,
  getPermissionsForSingleRole,
} from '../utils/boardRolePermissions';
import {
  Shield,
  Plus,
  Search,
  Filter,
  Radio,
  Edit2,
  Trash2,
  ChevronUp,
  ChevronDown,
  Award,
  UserCheck,
  Eye,
  CheckCircle,
  AlertCircle,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  Tv,
  Play,
  X,
  UserPlus,
  MapPin,
  Loader2,
} from 'lucide-react';

interface BoardOfficialsTabProps {
  board: CricketBoard;
  user: UserAccount | null;
  isAuthorizedAdmin: boolean;
  onNotify?: (message: string) => void;
}

export const BoardOfficialsTab: React.FC<BoardOfficialsTabProps> = ({
  board,
  user,
  isAuthorizedAdmin,
  onNotify,
}) => {
  const [officials, setOfficials] = useState<BoardOfficial[]>(() =>
    boardService.getOfficialsByBoardId(board.id)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingOfficial, setEditingOfficial] = useState<BoardOfficial | undefined>(undefined);
  const [previewOfficial, setPreviewOfficial] = useState<BoardOfficial | null>(null);

  // Appoint Regular User as Board Official Modal State
  const [isAppointModalOpen, setIsAppointModalOpen] = useState(false);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [candidatesError, setCandidatesError] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<
    {
      id: string;
      name: string;
      email: string;
      mobile: string;
      role: string;
      accountStatus?: string;
      isAppAdmin?: boolean;
      photoUrl?: string;
      isOnline: boolean;
      activeSessions?: number;
      lastSeenAt?: string | null;
      isAlreadyOfficial: boolean;
      officialId?: string;
      officialRole?: string;
      officialStatus?: 'ACTIVE' | 'INACTIVE' | null;
      canManageBoundary: boolean;
    }[]
  >([]);
  const [candidateStats, setCandidateStats] = useState<{
    total: number;
    online: number;
    offline: number;
    appointed: number;
  } | null>(null);
  const [candidateStatusFilter, setCandidateStatusFilter] = useState<'ALL' | 'ONLINE' | 'OFFLINE'>('ALL');
  const [candidateSearch, setCandidateSearch] = useState('');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>('');
  const [appointRole, setAppointRole] = useState('General Secretary');
  const [appointDesignation, setAppointDesignation] = useState('');
  const [appointCanBoundary, setAppointCanBoundary] = useState(true);
  const [appointing, setAppointing] = useState(false);
  const [confirmRemoveOfficial, setConfirmRemoveOfficial] = useState<BoardOfficial | null>(null);

  // Board Live Broadcast State
  const [boardMatches, setBoardMatches] = useState<CricketMatch[]>(() =>
    boardService.getMatchesByBoardId(board.id)
  );
  const [selectedMatchId, setSelectedMatchId] = useState<string>(() => {
    const existing = boardService.getMatchesByBoardId(board.id);
    const live = existing.find((m) => m.status === 'Live');
    if (live) return live.id;
    if (existing.length > 0) return existing[0].id;
    return '';
  });

  const [broadcastingOfficialId, setBroadcastingOfficialId] = useState<string | null>(null);
  const [broadcastTimer, setBroadcastTimer] = useState<number>(0);
  const [copiedLink, setCopiedLink] = useState(false);

  // Target match and overlay link
  const targetMatch = cricketEngine.getMatch(selectedMatchId) || (boardMatches.length > 0 ? boardMatches[0] : null);
  const overlayToken = targetMatch?.broadcastOverlay?.token;
  const overlayUrl = overlayToken
    ? `${window.location.origin}/broadcast/overlay?token=${encodeURIComponent(overlayToken)}`
    : '';

  useEffect(() => {
    if (broadcastTimer <= 0) {
      if (broadcastingOfficialId) setBroadcastingOfficialId(null);
      return;
    }
    const timer = setInterval(() => {
      setBroadcastTimer((prev) => {
        if (prev <= 1) {
          setBroadcastingOfficialId(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [broadcastTimer, broadcastingOfficialId]);

  const reloadData = () => {
    setOfficials(boardService.getOfficialsByBoardId(board.id));
    setBoardMatches(boardService.getMatchesByBoardId(board.id));
  };

  const handleSaveOfficial = (
    officialData: Partial<BoardOfficial> & { fullName: string; boardId: string; officialRole: string }
  ) => {
    if (!user) return;
    try {
      boardService.saveOfficial(officialData, user);
      reloadData();
      onNotify?.(
        editingOfficial ? 'Official profile updated successfully.' : 'New board official registered.'
      );
    } catch (err: any) {
      onNotify?.(`Error saving official: ${err?.message || 'Unknown error'}`);
    }
  };

  const openAppointModal = async () => {
    setIsAppointModalOpen(true);
    setCandidatesError(null);
    setCandidateSearch('');
    setCandidateStatusFilter('ALL');
    setSelectedCandidateId('');
    setAppointRole('General Secretary');
    setAppointDesignation('');
    setAppointCanBoundary(true);
    setCandidatesLoading(true);
    const res = await boardService.fetchOfficialCandidates(board.id);
    setCandidatesLoading(false);
    if (res.error) {
      setCandidatesError(res.error);
    }
    setCandidates(res.candidates);
    setCandidateStats(
      res.stats || {
        total: res.candidates.length,
        online: res.candidates.filter((c) => c.isOnline).length,
        offline: res.candidates.filter((c) => !c.isOnline).length,
        appointed: res.candidates.filter((c) => c.isAlreadyOfficial).length,
      }
    );
  };

  const handleAppointUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCandidateId) {
      setCandidatesError('Please select a registered user to appoint.');
      return;
    }
    setAppointing(true);
    setCandidatesError(null);
    const res = await boardService.appointUserAsBoardOfficial(board.id, {
      userId: selectedCandidateId,
      officialRole: appointRole.trim() || 'Board Official',
      designation: appointDesignation.trim() || appointRole.trim() || 'Board Official',
      canManageBoundary: appointCanBoundary,
    });
    setAppointing(false);
    if (res.error || !res.official) {
      setCandidatesError(res.error || 'Failed to appoint user.');
      return;
    }
    reloadData();
    setIsAppointModalOpen(false);
    onNotify?.(
      `${res.official.fullName} appointed as ${res.official.designation}${appointCanBoundary ? ' (Boundary Edit Access enabled)' : ''}.`
    );
  };

  const handleDeleteOfficial = (officialId: string) => {
    if (!user) return;
    const target = officials.find((o) => o.officialId === officialId);
    if (!target) return;
    setConfirmRemoveOfficial(target);
  };

  const executeConfirmedRemoveOfficial = async () => {
    if (!user || !confirmRemoveOfficial) return;
    const target = confirmRemoveOfficial;
    const officialId = target.officialId;
    setConfirmRemoveOfficial(null);
    try {
      const isAppointed = Boolean(
        target.linkedUserId || target.linkedUserEmail || target.isAppointedAccount
      );
      if (isAppointed) {
        const res = await boardService.revokeBoardOfficialAppointment(board.id, officialId);
        if (!res.success) {
          onNotify?.(`Error removing official: ${res.error || 'Unknown error'}`);
          return;
        }
      } else {
        boardService.deleteOfficial(officialId, user);
      }
      reloadData();
      onNotify?.('Official removed successfully.');
    } catch (err: any) {
      onNotify?.(`Error deleting official: ${err?.message || 'Unknown error'}`);
    }
  };

  const handleToggleStatus = (officialId: string, currentStatus: 'ACTIVE' | 'INACTIVE') => {
    if (!user) return;
    const nextStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      boardService.updateOfficialStatus(officialId, nextStatus, user);
      reloadData();
      onNotify?.(`Official status updated to ${nextStatus}.`);
    } catch (err: any) {
      onNotify?.(`Error: ${err?.message || 'Failed to update status'}`);
    }
  };

  const handleMoveOrder = (officialId: string, direction: 'up' | 'down') => {
    if (!user) return;
    const sorted = [...officials];
    const index = sorted.findIndex((o) => o.officialId === officialId);
    if (index < 0) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === sorted.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const temp = sorted[index];
    sorted[index] = sorted[targetIndex];
    sorted[targetIndex] = temp;

    boardService.reorderOfficials(
      board.id,
      sorted.map((o) => o.officialId),
      user
    );
    reloadData();
  };

  const handleBroadcastOfficial = (official: BoardOfficial) => {
    const graphicType = getOfficialGraphicType(official.officialRole);

    let matchToUse = cricketEngine.getMatch(selectedMatchId);
    if (!matchToUse) {
      matchToUse = boardService.ensureDemoOrLiveMatchForBoard(board.id);
      if (!matchToUse) {
        onNotify?.('No live match found. Please create or start a real match first to broadcast officials.');
        return;
      }
      setSelectedMatchId(matchToUse.id);
      setBoardMatches(boardService.getMatchesByBoardId(board.id));
    }

    const res = broadcastService.pushOfficialToBroadcast({
      boardId: board.id,
      matchId: matchToUse.id,
      official,
      graphicType,
      durationSeconds: 8,
    });

    if (res.success) {
      setBroadcastingOfficialId(official.officialId);
      setBroadcastTimer(8);
      onNotify?.(res.message);
    } else {
      onNotify?.(res.message);
    }
  };

  const handleDismissActiveGraphic = () => {
    if (targetMatch) {
      broadcastService.clearActiveGraphic(targetMatch.id, true);
      setBroadcastingOfficialId(null);
      setBroadcastTimer(0);
      onNotify?.('Live broadcast graphic dismissed back to Scorebug.');
    }
  };

  const handleCopyObsUrl = () => {
    if (!overlayUrl) return;
    navigator.clipboard.writeText(overlayUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
    onNotify?.('OBS / PRISM Browser Source URL copied to clipboard.');
  };

  const filteredOfficials = officials.filter((off) => {
    if (statusFilter !== 'ALL' && off.status !== statusFilter) return false;
    if (roleFilter !== 'ALL' && off.officialRole !== roleFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        off.fullName.toLowerCase().includes(q) ||
        off.designation.toLowerCase().includes(q) ||
        off.officialRole.toLowerCase().includes(q) ||
        (off.employeeId && off.employeeId.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const uniqueRoles = Array.from(new Set(officials.map((o) => o.officialRole)));

  return (
    <div className="space-y-6">
      {/* HEADER & ACTION BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-slate-900/80 border border-slate-800 rounded-3xl backdrop-blur shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white tracking-tight">Board Officials</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-bold">
                {officials.length} Registered
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Official governance directory, executive profiles, and live television overlay cards
            </p>
          </div>
        </div>

        {isAuthorizedAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openAppointModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 text-xs font-black shadow-lg shadow-emerald-600/25 transition-all"
            >
              <UserPlus className="w-4 h-4" />
              Appoint User as Official
            </button>
            <button
              onClick={() => {
                setEditingOfficial(undefined);
                setIsCreateModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition-all"
            >
              <Plus className="w-4 h-4" />
              Register Official
            </button>
          </div>
        )}
      </div>

      {/* LIVE BROADCAST TARGET & ON-AIR CONTROL DECK (App Admin Only) */}
      {isAuthorizedAdmin && (
        <div className="p-4 bg-slate-900/90 border border-indigo-500/30 rounded-3xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center flex-shrink-0">
              <Tv className="w-5 h-5 text-rose-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Live Broadcast Target</span>
                {targetMatch?.status === 'Live' ? (
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/30 text-[10px] font-black text-rose-400 uppercase animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400" /> On Air
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-400">
                    {targetMatch?.status || 'Active Match'}
                  </span>
                )}
              </div>

              {boardMatches.length > 1 ? (
                <select
                  value={selectedMatchId}
                  onChange={(e) => setSelectedMatchId(e.target.value)}
                  className="mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-white max-w-full focus:ring-1 focus:ring-indigo-500"
                >
                  {boardMatches.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.matchTitle} ({m.format} • {m.status})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="text-xs font-black text-white truncate mt-0.5">
                  {targetMatch?.matchTitle || `${board.name} Official Match Feed`}
                </div>
              )}
            </div>
          </div>

          {/* BROADCAST ACTIONS: OPEN OVERLAY & COPY OBS URL */}
          <div className="flex flex-wrap items-center gap-2">
            {overlayUrl && (
              <>
                <button
                  onClick={handleCopyObsUrl}
                  title="Copy OBS / PRISM Browser Source link for this Board's broadcast"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white transition-all shadow-sm"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                  <span>{copiedLink ? 'OBS URL Copied' : 'Copy OBS URL'}</span>
                </button>

                <a
                  href={overlayUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/40 border border-indigo-500/40 text-xs font-bold text-indigo-300 hover:text-white transition-all shadow-sm"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Open Live Overlay</span>
                </a>
              </>
            )}

            {broadcastingOfficialId && (
              <button
                onClick={handleDismissActiveGraphic}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-black text-white transition-all shadow-lg shadow-rose-600/30 animate-pulse"
                title="Immediately dismiss official card back to scorebug"
              >
                <X className="w-3.5 h-3.5" />
                <span>Dismiss ({broadcastTimer}s)</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE ON-AIR BROADCAST BANNER */}
      {isAuthorizedAdmin && broadcastingOfficialId && (
        <div className="p-4 bg-gradient-to-r from-rose-950/80 via-slate-900 to-indigo-950/80 border border-rose-500/50 rounded-2xl shadow-xl flex items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-600 flex items-center justify-center text-white font-black text-xs shadow-md shadow-rose-600/50">
              LIVE
            </div>
            <div>
              <div className="text-xs font-black text-white">
                NOW BROADCASTING ON TELEVISION OVERLAY: {officials.find((o) => o.officialId === broadcastingOfficialId)?.fullName || 'Official Graphic'}
              </div>
              <div className="text-[11px] text-rose-300 font-medium">
                {officials.find((o) => o.officialId === broadcastingOfficialId)?.designation || ''} • On air for next {broadcastTimer} seconds
              </div>
            </div>
          </div>
          <button
            onClick={handleDismissActiveGraphic}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
          >
            Clear to Scorebug
          </button>
        </div>
      )}

      {/* FILTER & SEARCH BAR */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 p-4 bg-slate-900/50 border border-slate-800/80 rounded-2xl">
        {/* SEARCH */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, role, title, or ID..."
            className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
          />
        </div>

        {/* STATUS & ROLE FILTERS */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  statusFilter === st
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {uniqueRoles.length > 0 && (
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-indigo-500 transition-all"
            >
              <option value="ALL">All Roles ({uniqueRoles.length})</option>
              {uniqueRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* OFFICIALS GRID */}
      {filteredOfficials.length === 0 ? (
        <div className="p-12 text-center bg-slate-900/40 border border-dashed border-slate-800 rounded-3xl space-y-3">
          <Shield className="w-12 h-12 text-slate-600 mx-auto" />
          <div className="text-base font-bold text-slate-300">No Board Officials Found</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {searchQuery
              ? 'No officials matched your search criteria. Try adjusting filters.'
              : 'No officials have been added yet under this board. Click "Register Official" to add the President, Chairman, or Committee Members.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredOfficials.map((official, idx) => {
            const photoUrl = BoardOfficialImageResolver.resolve(official, board);
            const isSilhouette = BoardOfficialImageResolver.isSilhouette(photoUrl);

            return (
              <div
                key={official.officialId}
                className="p-5 bg-slate-900/90 border border-slate-800 rounded-3xl shadow-xl flex flex-col justify-between hover:border-slate-700 transition-all group relative overflow-hidden"
              >
                {/* SUBTLE ACCENT LINE */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-500 opacity-60 group-hover:opacity-100 transition-opacity" />

                <div className="space-y-4">
                  {/* TOP ROW: AVATAR + ORDER + STATUS */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <img
                          src={photoUrl}
                          alt={official.fullName}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 rounded-2xl object-cover border-2 border-indigo-500/30 bg-slate-950 shadow-md"
                        />
                        {isSilhouette && (
                          <span
                            title="Silhouette placeholder: Upload actual photo for HD television overlay"
                            className="absolute -bottom-1 -right-1 p-1 bg-slate-950 border border-slate-700 rounded-full text-slate-400"
                          >
                            <Shield className="w-3 h-3 text-amber-400" />
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-slate-500">
                            #{official.displayOrder}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                              official.status === 'ACTIVE'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-slate-800 text-slate-400 border border-slate-700'
                            }`}
                          >
                            {official.status}
                          </span>
                        </div>
                        <h3 className="text-base font-black text-white group-hover:text-indigo-200 transition-colors mt-0.5">
                          {official.fullName}
                        </h3>
                        <div className="text-xs font-semibold text-indigo-400">
                          {official.designation}
                        </div>
                      </div>
                    </div>

                    {/* ORDER REORDER BUTTONS */}
                    {isAuthorizedAdmin && (
                      <div className="flex flex-col gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleMoveOrder(official.officialId, 'up')}
                          disabled={idx === 0}
                          title="Move priority up"
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white disabled:opacity-20"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleMoveOrder(official.officialId, 'down')}
                          disabled={idx === filteredOfficials.length - 1}
                          title="Move priority down"
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white disabled:opacity-20"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* ROLE BADGE & META */}
                  <div className="space-y-2 pt-1 border-t border-slate-800/80">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 font-bold text-slate-300 flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-amber-400" />
                        {official.officialRole}
                      </span>
                      {official.employeeId && (
                        <span className="font-mono text-[11px] text-slate-400">
                          ID: {official.employeeId}
                        </span>
                      )}
                    </div>

                    {Boolean(
                      official.linkedUserId ||
                        official.linkedUserEmail ||
                        (official as any).isAppointedAccount
                    ) && (
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
                            <UserCheck className="w-3 h-3" />
                            Appointed App User
                          </span>
                          {official.canManageBoundary !== false &&
                            official.status === 'ACTIVE' &&
                            getPermissionsForSingleRole(
                              official.officialRole || official.designation,
                              official.canManageBoundary
                            ).canEditBoundary && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-bold text-cyan-200">
                                <MapPin className="w-3 h-3" />
                                Boundary Edit
                              </span>
                            )}
                        </div>
                        {official.status === 'ACTIVE' && (() => {
                          const rp = getPermissionsForSingleRole(
                            official.officialRole || official.designation,
                            official.canManageBoundary
                          );
                          return (
                            <div className="p-2 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                Access: {rp.tierLabel}
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {rp.allowedBadges.map((b) => (
                                  <span
                                    key={b}
                                    className="px-1.5 py-0.5 rounded bg-slate-800 text-[9px] font-semibold text-slate-200 border border-slate-700/70"
                                  >
                                    {b}
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    {official.bio && (
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {official.bio}
                      </p>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                      <span>Since: {official.startDate || 'Foundation'}</span>
                      {official.broadcastPublic ? (
                        <span className="text-emerald-400 font-semibold flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> Broadcast Ready
                        </span>
                      ) : (
                        <span className="text-slate-500 font-medium">Internal Only</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* BOTTOM ACTIONS BAR */}
                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                  {/* BROADCAST PUSH ACTION (App Admin Only) */}
                  {isAuthorizedAdmin && (
                    <button
                      onClick={() => handleBroadcastOfficial(official)}
                      title="Push official intro graphic to live television overlay"
                      className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                        broadcastingOfficialId === official.officialId
                          ? 'bg-rose-600 text-white animate-pulse shadow-rose-600/30'
                          : 'bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 hover:text-white'
                      }`}
                    >
                      <Radio className={`w-3.5 h-3.5 ${broadcastingOfficialId === official.officialId ? 'text-white animate-spin' : 'text-indigo-400 animate-pulse'}`} />
                      {broadcastingOfficialId === official.officialId ? `ON AIR (${broadcastTimer}s)` : 'Push to Broadcast'}
                    </button>
                  )}

                  {/* PREVIEW BUTTON */}
                  <button
                    onClick={() => setPreviewOfficial(official)}
                    title="Preview Official Profile Graphic"
                    className={`p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all ${
                      !isAuthorizedAdmin ? 'flex-1 flex items-center justify-center gap-1.5 text-xs font-bold' : ''
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {!isAuthorizedAdmin && <span>View Official Card</span>}
                  </button>

                  {/* ADMIN EDIT / DELETE */}
                  {isAuthorizedAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingOfficial(official);
                          setIsCreateModalOpen(true);
                        }}
                        title="Edit official details"
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleToggleStatus(official.officialId, official.status)}
                        title={official.status === 'ACTIVE' ? 'Deactivate official' : 'Activate official'}
                        className={`p-2 rounded-xl border transition-all ${
                          official.status === 'ACTIVE'
                            ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-400 hover:text-amber-300'
                            : 'bg-emerald-950/40 border-emerald-700/60 text-emerald-400'
                        }`}
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleDeleteOfficial(official.officialId)}
                        title="Delete official"
                        className="p-2 rounded-xl bg-rose-950/30 hover:bg-rose-900/50 border border-rose-800/60 text-rose-400 hover:text-rose-200 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT MODAL (App Admin Only) */}
      {isAuthorizedAdmin && isCreateModalOpen && user && (
        <CreateBoardOfficialModal
          board={board}
          user={user}
          official={editingOfficial}
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSave={handleSaveOfficial}
        />
      )}

      {/* APPOINT EXISTING APP USER AS BOARD OFFICIAL (App Admin Only) */}
      {isAuthorizedAdmin && isAppointModalOpen && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
          <div className="bg-slate-900 border border-emerald-500/35 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl my-auto">
            <div className="p-5 bg-slate-950/85 border-b border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300 shrink-0">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-white truncate">Appoint User as Board Official</h3>
                  <p className="text-xs text-emerald-400 truncate">{board.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAppointModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAppointUser} className="p-5 space-y-4">
              {candidatesError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{candidatesError}</span>
                </div>
              )}

              {/* Search Registered Users */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-200">
                    Select Registered User (Online &amp; Offline) <span className="text-rose-400">*</span>
                  </label>
                  {candidateStats && (
                    <span className="text-[10px] font-bold text-slate-400">
                      {candidateStats.total} Total • <span className="text-emerald-300">{candidateStats.online} Online</span> • <span className="text-slate-300">{candidateStats.offline} Offline</span>
                    </span>
                  )}
                </div>

                {/* Online / Offline Filter Tabs */}
                <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                  {([
                    { id: 'ALL', label: `All (${candidateStats?.total ?? candidates.length})` },
                    { id: 'ONLINE', label: `Online (${candidateStats?.online ?? candidates.filter((c) => c.isOnline).length})` },
                    { id: 'OFFLINE', label: `Offline (${candidateStats?.offline ?? candidates.filter((c) => !c.isOnline).length})` },
                  ] as const).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCandidateStatusFilter(tab.id)}
                      className={`py-1.5 px-2 rounded-lg text-[10px] font-black uppercase tracking-wide transition cursor-pointer ${
                        candidateStatusFilter === tab.id
                          ? tab.id === 'ONLINE'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-slate-800 text-white border border-slate-700'
                          : 'text-slate-400 hover:text-white border border-transparent'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={candidateSearch}
                    onChange={(e) => setCandidateSearch(e.target.value)}
                    placeholder="Search user by name, email, mobile, role, or ID..."
                    className="w-full pl-8 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>

                <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                  {candidatesLoading ? (
                    <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-400">
                      <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                      <span>Loading all registered users (online &amp; offline)...</span>
                    </div>
                  ) : (
                    (() => {
                      const q = candidateSearch.trim().toLowerCase();
                      const filtered = candidates.filter((c) => {
                        if (candidateStatusFilter === 'ONLINE' && !c.isOnline) return false;
                        if (candidateStatusFilter === 'OFFLINE' && c.isOnline) return false;
                        if (!q) return true;
                        return (
                          c.name.toLowerCase().includes(q) ||
                          (c.email || '').toLowerCase().includes(q) ||
                          (c.mobile || '').toLowerCase().includes(q) ||
                          (c.role || '').toLowerCase().includes(q) ||
                          (c.id || '').toLowerCase().includes(q)
                        );
                      });
                      if (filtered.length === 0) {
                        return (
                          <div className="py-6 text-center text-xs text-slate-400">
                            No matching registered users found.
                          </div>
                        );
                      }
                      const formatLastSeen = (iso?: string | null) => {
                        if (!iso) return 'Offline';
                        const diffMs = Date.now() - Date.parse(iso);
                        if (!Number.isFinite(diffMs) || diffMs < 0) return 'Offline';
                        const mins = Math.floor(diffMs / 60_000);
                        if (mins < 60) return `Offline • ${Math.max(1, mins)}m ago`;
                        const hrs = Math.floor(mins / 60);
                        if (hrs < 24) return `Offline • ${hrs}h ago`;
                        const days = Math.floor(hrs / 24);
                        return `Offline • ${days}d ago`;
                      };
                      return filtered.map((cand) => {
                        const selected = selectedCandidateId === cand.id;
                        return (
                          <button
                            key={cand.id}
                            type="button"
                            onClick={() => {
                              setSelectedCandidateId(cand.id);
                              if (cand.officialRole) setAppointRole(cand.officialRole);
                              setAppointCanBoundary(cand.isAlreadyOfficial ? cand.canManageBoundary : true);
                            }}
                            className={`w-full text-left p-2.5 rounded-xl border flex items-center justify-between gap-2 transition cursor-pointer ${
                              selected
                                ? 'bg-emerald-500/20 border-emerald-400 text-white'
                                : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-200'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    cand.isOnline
                                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                                      : 'bg-slate-500'
                                  }`}
                                  title={cand.isOnline ? 'Online now' : 'Offline'}
                                />
                                <span className="truncate">{cand.name}</span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                                    cand.isOnline
                                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                                  }`}
                                >
                                  {cand.isOnline ? 'Online' : 'Offline'}
                                </span>
                                {cand.isAlreadyOfficial && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-black uppercase">
                                    {cand.officialRole || 'Official'}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate mt-0.5 pl-3.5">
                                {[cand.email, cand.mobile].filter(Boolean).join(' • ') || cand.role}
                                {!cand.isOnline && cand.lastSeenAt ? ` • ${formatLastSeen(cand.lastSeenAt)}` : ''}
                              </div>
                            </div>
                            {selected && <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />}
                          </button>
                        );
                      });
                    })()
                  )}
                </div>
              </div>

              {/* Role & Designation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-200 block mb-1">Official Role</label>
                  <select
                    value={appointRole}
                    onChange={(e) => {
                      const nextRole = e.target.value;
                      setAppointRole(nextRole);
                      const nextPerms = getPermissionsForSingleRole(nextRole);
                      setAppointCanBoundary(nextPerms.canEditBoundary);
                    }}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-400"
                  >
                    <optgroup label="Executive Leadership">
                      {BOARD_OFFICIAL_ROLE_OPTIONS.filter((r) => r.group === 'Executive').map((r) => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Panels & Operations">
                      {BOARD_OFFICIAL_ROLE_OPTIONS.filter((r) => r.group === 'Panels & Operations').map((r) => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Support & Media">
                      {BOARD_OFFICIAL_ROLE_OPTIONS.filter((r) => r.group === 'Support & Media').map((r) => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </optgroup>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-200 block mb-1">
                    Custom Title <span className="text-slate-500 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={appointDesignation}
                    onChange={(e) => setAppointDesignation(e.target.value)}
                    placeholder="e.g. Fixture Coordinator"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              {/* Live Role Permissions Preview */}
              {(() => {
                const previewPerms = getPermissionsForSingleRole(appointRole, appointCanBoundary);
                return (
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-emerald-500/30 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5" />
                        Role Access: {previewPerms.tierLabel}
                      </span>
                      <span className="text-[10px] font-bold text-amber-300">{appointRole}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{previewPerms.summary}</p>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {previewPerms.allowedBadges.map((badge) => (
                        <span
                          key={badge}
                          className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-bold text-emerald-200"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Boundary Permission Toggle */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/30 cursor-pointer">
                <input
                  type="checkbox"
                  checked={appointCanBoundary}
                  onChange={(e) => setAppointCanBoundary(e.target.checked)}
                  className="mt-0.5 accent-emerald-400 w-4 h-4"
                />
                <div className="text-xs">
                  <div className="font-bold text-cyan-200 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Allow defining &amp; updating Board Boundary on Google Maps</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    When enabled, this user can draw, edit, and save this board&apos;s jurisdiction boundary directly from the map.
                  </p>
                </div>
              </label>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAppointModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={appointing || !selectedCandidateId}
                  className="px-5 py-2 rounded-xl text-xs font-black bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 flex items-center gap-1.5 transition"
                >
                  {appointing ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                  <span>{appointing ? 'Appointing...' : 'Appoint Official'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IN-APP CONFIRM REMOVE OFFICIAL MODAL */}
      {isAuthorizedAdmin && confirmRemoveOfficial && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="w-full max-w-sm bg-slate-900 border border-rose-500/40 rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-white">Remove Board Official?</h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Are you sure you want to remove <strong className="text-white">{confirmRemoveOfficial.fullName}</strong> ({confirmRemoveOfficial.designation || confirmRemoveOfficial.officialRole}) from {board.name}? Their board permissions and official badge will be revoked immediately.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmRemoveOfficial(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeConfirmedRemoveOfficial}
                className="px-4 py-2 rounded-xl text-xs font-black bg-rose-500 hover:bg-rose-400 text-white cursor-pointer"
              >
                Remove Official
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LIVE TELEVISION GRAPHIC PREVIEW MODAL */}
      {previewOfficial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/60">
              <div className="flex items-center gap-2">
                <Tv className="w-4 h-4 text-indigo-400" />
                <span className="text-sm font-black text-white">Broadcast Overlay Television Preview</span>
              </div>
              <button
                onClick={() => setPreviewOfficial(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* PREVIEW CONTAINER SIMULATING 16:9 TELEVISION FEED */}
            <div className="p-6 bg-slate-950 relative min-h-[220px] flex flex-col justify-end">
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-black uppercase">
                  SIMULATED ON-AIR FEED
                </span>
                <span className="text-[10px] font-mono text-slate-500">{board.name}</span>
              </div>

              <BoardOfficialGraphic
                type={getOfficialGraphicType(previewOfficial.officialRole)}
                matchState={
                  targetMatch
                    ? {
                        matchId: targetMatch.id,
                        boardId: board.id,
                        secureToken: targetMatch.broadcastOverlay?.token || '',
                        broadcastStatus: 'LIVE',
                        competitionName: targetMatch.competitionName || 'Board Championship',
                        matchTitle: targetMatch.matchTitle,
                        venue: targetMatch.venue || 'Club Ground',
                        format: targetMatch.format,
                        homeTeam: targetMatch.teamA.teamName,
                        awayTeam: targetMatch.teamB.teamName,
                        homeShortName: targetMatch.teamA.shortName || 'HME',
                        awayShortName: targetMatch.teamB.shortName || 'AWY',
                        innings: 1,
                        runs: 142,
                        wickets: 3,
                        overs: '14.2',
                        legalBalls: 86,
                        totalOvers: 20,
                        currentRunRate: 9.9,
                        matchStatus: 'Live',
                      } as any
                    : undefined
                }
                activeGraphic={{
                  id: 'prev_1',
                  type: getOfficialGraphicType(previewOfficial.officialRole),
                  title: previewOfficial.designation || 'DATA NOT AVAILABLE',
                  subtitle: previewOfficial.fullName || 'DATA NOT AVAILABLE',
                  durationSeconds: 8,
                  priority: 999,
                  startedAt: Date.now(),
                  source: 'MANUAL_OPERATOR',
                  data: {
                    official: previewOfficial,
                    boardId: board.id,
                    boardName: board.name,
                    boardLogo: board.logo,
                  },
                }}
                template={BUILTIN_BROADCAST_TEMPLATES[0]}
              />
            </div>

            <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">
                Resolution: Full-HD (1920x1080) Broadcast Standard Lower-Third
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPreviewOfficial(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 hover:text-white"
                >
                  Close
                </button>
                {isAuthorizedAdmin && (
                  <button
                    onClick={() => {
                      handleBroadcastOfficial(previewOfficial);
                      setPreviewOfficial(null);
                    }}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-black text-white shadow-lg shadow-indigo-600/30"
                  >
                    <Radio className="w-3.5 h-3.5" />
                    Push to Broadcast Now
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function getOfficialGraphicType(role: string) {
  const normalized = role.toLowerCase();
  if (normalized.includes('president')) return 'OFFICIAL_PRESIDENT';
  if (normalized.includes('chairman') && normalized.includes('selection')) return 'OFFICIAL_SELECTION_PANEL';
  if (normalized.includes('scheduling')) return 'OFFICIAL_SCHEDULING_PANEL';
  if (normalized.includes('umpire') || normalized.includes('referee')) return 'OFFICIAL_UMPIRES_PANEL';
  if (normalized.includes('disciplinary')) return 'OFFICIAL_DISCIPLINARY_PANEL';
  if (normalized.includes('tournament director') || normalized.includes('tournament committee')) return 'OFFICIAL_TOURNAMENT_COMMITTEE';
  if (normalized.includes('cricket committee') || normalized.includes('advisory')) return 'OFFICIAL_CRICKET_COMMITTEE';
  if (normalized.includes('vice president')) return 'OFFICIAL_VICE_PRESIDENT';
  if (normalized.includes('general secretary') || normalized.includes('secretary')) return 'OFFICIAL_GENERAL_SECRETARY';
  if (normalized.includes('treasurer') || normalized.includes('finance')) return 'OFFICIAL_TREASURER';
  if (normalized.includes('chief executive') || normalized.includes('ceo')) return 'OFFICIAL_CHIEF_EXECUTIVE';
  if (normalized.includes('competition director')) return 'OFFICIAL_COMPETITION_DIRECTOR';
  if (normalized.includes('media') || normalized.includes('communications')) return 'OFFICIAL_MEDIA_MANAGER';
  if (normalized.includes('operations') || normalized.includes('coordinator')) return 'OFFICIAL_CRICKET_OPERATIONS';
  if (normalized.includes('executive member') || normalized.includes('board member')) return 'OFFICIAL_EXECUTIVE_MEMBER';
  if (normalized.includes('dignitary') || normalized.includes('guest')) return 'OFFICIAL_DIGNITARY';
  if (normalized.includes('committee') || normalized.includes('lineup')) return 'OFFICIAL_COMMITTEE_LINEUP';
  if (normalized.includes('chairman')) return 'OFFICIAL_CHAIRMAN';
  if (normalized.includes('presenter')) return 'OFFICIAL_AWARD_PRESENTER';
  if (normalized.includes('ceremony')) return 'OFFICIAL_CEREMONY';
  return 'OFFICIAL_PROFILE';
}
