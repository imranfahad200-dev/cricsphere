import React from 'react';
import {
  BroadcastMatchState,
  BroadcastTemplateConfig,
  BroadcastActiveGraphic,
  BroadcastSponsor,
  BroadcastGraphicType,
  BoardOfficial,
} from '../../../types';
import { BoardOfficialImageResolver } from '../../../services/boardOfficialImageResolver';
import { boardService } from '../../../services/boardService';
import { Shield, Award, Calendar, Briefcase, CheckCircle2, UserCheck, Star, Sparkles } from 'lucide-react';

interface BoardOfficialGraphicProps {
  type: BroadcastGraphicType;
  matchState: BroadcastMatchState;
  activeGraphic?: BroadcastActiveGraphic | null;
  template: BroadcastTemplateConfig;
  sponsor?: BroadcastSponsor | null;
}

export const BoardOfficialGraphic: React.FC<BoardOfficialGraphicProps> = ({
  type,
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const gData = activeGraphic?.data || {};

  // Resolve official data either from graphic payload or boardService
  let official: Partial<BoardOfficial> = {
    fullName: gData.fullName || activeGraphic?.title || 'Board Official',
    designation: gData.designation || activeGraphic?.subtitle || 'Executive Officer',
    officialRole: gData.officialRole || 'Board Official',
    photo: gData.photo,
    bio: gData.bio,
    employeeId: gData.employeeId,
    startDate: gData.startDate,
  };

  if (gData.officialId) {
    const found = boardService.getOfficialById(gData.officialId);
    if (found) {
      official = { ...found, ...official };
    }
  }

  const currentBoardId = (matchState as any)?.boardId || gData.boardId;
  const board = currentBoardId ? boardService.getBoardById(currentBoardId) : undefined;

  // Enforce Board Isolation: official graphic from one board must never appear on another board's match
  if (gData.boardId && matchState?.boardId && gData.boardId !== matchState.boardId) {
    return null;
  }

  const boardName = gData.boardName || board?.name || 'Cricket Board Administration';
  const boardLogo = gData.boardLogo || board?.logo;

  const photoUrl = BoardOfficialImageResolver.resolve(
    {
      officialId: official.officialId || 'tmp',
      boardId: board?.id || 'tmp',
      fullName: official.fullName || '',
      photo: official.photo,
      designation: official.designation || '',
      officialRole: official.officialRole || '',
      status: 'ACTIVE',
      displayOrder: 1,
      broadcastPublic: true,
      createdAt: '',
      updatedAt: '',
    },
    board
  );

  const getHeaderRoleBadge = (gType: BroadcastGraphicType): { title: string; color: string } => {
    switch (gType) {
      case 'OFFICIAL_PRESIDENT':
        return { title: 'PRESIDENT & EXECUTIVE PATRON', color: '#F59E0B' };
      case 'OFFICIAL_CHAIRMAN':
        return { title: 'CHAIRMAN OF THE BOARD', color: '#F59E0B' };
      case 'OFFICIAL_VICE_PRESIDENT':
        return { title: 'VICE PRESIDENT', color: '#38BDF8' };
      case 'OFFICIAL_GENERAL_SECRETARY':
        return { title: 'GENERAL SECRETARY', color: '#10B981' };
      case 'OFFICIAL_TREASURER':
        return { title: 'HONORARY TREASURER & FINANCE HEAD', color: '#34D399' };
      case 'OFFICIAL_CHIEF_EXECUTIVE':
        return { title: 'CHIEF EXECUTIVE OFFICER', color: '#6366F1' };
      case 'OFFICIAL_SELECTION_PANEL':
        return { title: 'SELECTION COMMITTEE CHAIRMAN / MEMBER', color: '#F97316' };
      case 'OFFICIAL_SCHEDULING_PANEL':
        return { title: 'TOURNAMENT SCHEDULING COMMITTEE', color: '#06B6D4' };
      case 'OFFICIAL_UMPIRES_PANEL':
        return { title: 'HEAD OF UMPIRES & MATCH REFEREES', color: '#EC4899' };
      case 'OFFICIAL_DISCIPLINARY_PANEL':
        return { title: 'DISCIPLINARY COMMITTEE HEAD', color: '#EF4444' };
      case 'OFFICIAL_TOURNAMENT_COMMITTEE':
        return { title: 'TOURNAMENT DIRECTOR & COMMITTEE', color: '#8B5CF6' };
      case 'OFFICIAL_CRICKET_COMMITTEE':
        return { title: 'CRICKET COMMITTEE CHAIRMAN / MEMBER', color: '#14B8A6' };
      case 'OFFICIAL_MEDIA_MANAGER':
        return { title: 'MEDIA & COMMUNICATIONS MANAGER', color: '#E11D48' };
      case 'OFFICIAL_CRICKET_OPERATIONS':
        return { title: 'CRICKET OPERATIONS MANAGER', color: '#0284C7' };
      case 'OFFICIAL_EXECUTIVE_MEMBER':
        return { title: 'EXECUTIVE COMMITTEE MEMBER', color: '#A855F7' };
      case 'OFFICIAL_DIGNITARY':
        return { title: 'SPECIAL DIGNITARY & HONORED GUEST', color: '#FBBF24' };
      case 'OFFICIAL_COMMITTEE_LINEUP':
        return { title: 'BOARD OFFICIALS & COMMITTEE LINEUP', color: '#F59E0B' };
      case 'OFFICIAL_COMPETITION_DIRECTOR':
        return { title: 'TOURNAMENT & COMPETITION DIRECTOR', color: '#F59E0B' };
      case 'OFFICIAL_HEAD_OF_OFFICIALS':
        return { title: 'CHIEF SCORER & MATCH REFEREE HEAD', color: '#3B82F6' };
      case 'OFFICIAL_AWARD_PRESENTER':
        return { title: 'HONORED GUEST & AWARD PRESENTER', color: '#FBBF24' };
      case 'OFFICIAL_CEREMONY':
        return { title: 'OFFICIAL CEREMONY & DIGNITARY', color: '#EAB308' };
      case 'OFFICIAL_APPOINTMENT':
        return { title: 'OFFICIAL GOVERNANCE APPOINTMENT', color: '#38BDF8' };
      default:
        return { title: official.officialRole?.toUpperCase() || 'BOARD EXECUTIVE', color: template.primaryColor };
    }
  };

  const badgeInfo = getHeaderRoleBadge(type);

  // Group views for Executive Committee & Leadership
  if (type === 'OFFICIAL_EXECUTIVE_COMMITTEE' || type === 'OFFICIAL_FULL_LEADERSHIP') {
    const allBoardOfficials = board ? boardService.getOfficialsByBoardId(board.id) : [];
    const displayList = allBoardOfficials.slice(0, 6);

    return (
      <div className="flex flex-col items-center justify-center p-6 animate-in fade-in zoom-in-95 duration-300 select-none">
        <div
          className="w-full max-w-4xl rounded-3xl border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white"
          style={{
            background: template.backgroundStyle,
            borderColor: badgeInfo.color,
          }}
        >
          {/* HEADER */}
          <div
            className="px-6 py-4 flex items-center justify-between border-b"
            style={{
              backgroundColor: `${badgeInfo.color}22`,
              borderColor: `${badgeInfo.color}40`,
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center text-slate-950 font-black"
                style={{ backgroundColor: badgeInfo.color }}
              >
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black tracking-widest uppercase" style={{ color: badgeInfo.color }}>
                  {boardName}
                </div>
                <h2 className="text-lg font-black tracking-tight text-white">
                  Executive Committee & Board Leadership
                </h2>
              </div>
            </div>
            {sponsor?.logoUrl && (
              <div className="flex items-center gap-2 px-3 py-1 bg-black/40 rounded-xl border border-white/10">
                <span className="text-[10px] uppercase font-bold text-slate-400">Presented By</span>
                <img src={sponsor.logoUrl} alt={sponsor.name} className="h-6 max-w-[90px] object-contain" />
              </div>
            )}
          </div>

          {/* GRID OF OFFICIALS */}
          <div className="p-6 grid grid-cols-2 sm:grid-cols-3 gap-4">
            {displayList.map((off) => {
              const offPhoto = BoardOfficialImageResolver.resolve(off, board);
              return (
                <div
                  key={off.officialId}
                  className="p-3 rounded-2xl bg-black/40 border border-white/10 flex items-center gap-3"
                >
                  <img
                    src={offPhoto}
                    alt={off.fullName}
                    className="w-12 h-12 rounded-xl object-cover border border-white/20 bg-slate-950 flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-black text-white truncate">{off.fullName}</div>
                    <div className="text-[11px] font-semibold truncate" style={{ color: badgeInfo.color }}>
                      {off.designation}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">{off.officialRole}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // STANDARD LOWER THIRD / POPUP FOR INDIVIDUAL OFFICIAL
  return (
    <div className="absolute bottom-14 left-1/2 -translate-x-1/2 w-full max-w-2xl px-4 z-40 animate-in slide-in-from-bottom-8 duration-300 select-none">
      <div
        className="rounded-2xl border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white relative"
        style={{
          background: template.backgroundStyle,
          borderColor: badgeInfo.color,
        }}
      >
        {/* TOP ACCENT STRIP */}
        <div
          className="h-1.5 w-full"
          style={{
            background: `linear-gradient(90deg, ${badgeInfo.color} 0%, #FFFFFF 50%, ${badgeInfo.color} 100%)`,
          }}
        />

        <div className="p-4 sm:p-5 flex items-center gap-4 sm:gap-5">
          {/* OFFICIAL PHOTO PORTRAIT */}
          <div className="relative flex-shrink-0">
            <div
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 shadow-xl bg-slate-950 flex items-center justify-center"
              style={{ borderColor: badgeInfo.color }}
            >
              <img
                src={photoUrl}
                alt={official.fullName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            {/* OFFICIAL BADGE PIN */}
            <div
              className="absolute -bottom-2 -right-2 p-1.5 rounded-xl shadow-lg flex items-center justify-center text-slate-950"
              style={{ backgroundColor: badgeInfo.color }}
            >
              <Award className="w-4 h-4" />
            </div>
          </div>

          {/* OFFICIAL IDENTITY & DESIGNATION */}
          <div className="flex-1 min-w-0">
            {/* BADGE ROW */}
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span
                className="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider text-slate-950"
                style={{ backgroundColor: badgeInfo.color }}
              >
                {badgeInfo.title}
              </span>
              {boardName && (
                <span className="text-[11px] font-bold text-slate-300 truncate max-w-[200px]">
                  {boardName}
                </span>
              )}
            </div>

            {/* FULL NAME */}
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight truncate drop-shadow">
              {official.fullName?.trim() || 'DATA NOT AVAILABLE'}
            </h1>

            {/* EXACT DESIGNATION */}
            <div className="text-xs sm:text-sm font-bold truncate mt-0.5" style={{ color: badgeInfo.color }}>
              {official.designation?.trim() || official.officialRole?.trim() || 'DATA NOT AVAILABLE'}
            </div>

            {/* BIO EXCERPT / CREDENTIALS (IF AVAILABLE) */}
            <p className="text-[11px] text-slate-300 line-clamp-1 mt-1 leading-snug">
              {official.bio?.trim() || 'Official Board Governance Credentials'}
            </p>

            {/* TENURE OR ID ROW */}
            <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-1 font-mono">
              {official.startDate && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-500" />
                  Tenure: {official.startDate}
                </span>
              )}
              {official.employeeId && (
                <span>ID: {official.employeeId}</span>
              )}
            </div>
          </div>

          {/* RIGHT SIDE: BOARD LOGO & SPONSOR */}
          <div className="hidden sm:flex flex-col items-end justify-between self-stretch flex-shrink-0 pl-2 border-l border-white/10">
            {boardLogo ? (
              <img src={boardLogo} alt={boardName} className="h-10 max-w-[60px] object-contain rounded-lg" />
            ) : (
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs text-slate-950"
                style={{ backgroundColor: badgeInfo.color }}
              >
                CS
              </div>
            )}

            {sponsor?.logoUrl && (
              <div className="flex flex-col items-end mt-2">
                <span className="text-[9px] uppercase font-bold text-slate-400">Broadcast Partner</span>
                <img src={sponsor.logoUrl} alt={sponsor.name} className="h-5 max-w-[70px] object-contain" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
