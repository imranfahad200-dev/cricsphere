import React from 'react';
import {
  BroadcastMatchState,
  BroadcastTemplateConfig,
  BroadcastActiveGraphic,
  BroadcastSponsor,
  BroadcastGraphicType,
  BoardOfficial,
  CricketBoard,
} from '../../../types';
import { BoardOfficialImageResolver } from '../../../services/boardOfficialImageResolver';
import { boardService } from '../../../services/boardService';
import { useSmartCutoutPhoto } from '../../../utils/playerCutout';
import {
  BroadcastPackageTheme,
  getBroadcastPackage,
} from '../../../services/broadcastPackageRegistry';
import { Shield, MapPin, Calendar, Hash, Award } from 'lucide-react';

interface BoardOfficialGraphicProps {
  type: BroadcastGraphicType;
  matchState: BroadcastMatchState;
  activeGraphic?: BroadcastActiveGraphic | null;
  template: BroadcastTemplateConfig;
  sponsor?: BroadcastSponsor | null;
  broadcastPackage?: BroadcastPackageTheme;
}

function getInitials(name?: string): string {
  if (!name) return 'CS';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getRolePalette(gType: BroadcastGraphicType, fallbackRole?: string, fallbackColor?: string) {
  switch (gType) {
    case 'OFFICIAL_PRESIDENT':
      return { title: 'PRESIDENT & EXECUTIVE PATRON', primary: '#FACC15', secondary: '#F97316' };
    case 'OFFICIAL_CHAIRMAN':
      return { title: 'CHAIRMAN OF THE BOARD', primary: '#FACC15', secondary: '#EAB308' };
    case 'OFFICIAL_VICE_PRESIDENT':
      return { title: 'VICE PRESIDENT', primary: '#22D3EE', secondary: '#3B82F6' };
    case 'OFFICIAL_GENERAL_SECRETARY':
      return { title: 'GENERAL SECRETARY', primary: '#34D399', secondary: '#0EA5E9' };
    case 'OFFICIAL_TREASURER':
      return { title: 'HONORARY TREASURER', primary: '#10B981', secondary: '#FACC15' };
    case 'OFFICIAL_CHIEF_EXECUTIVE':
      return { title: 'CHIEF EXECUTIVE OFFICER', primary: '#818CF8', secondary: '#22D3EE' };
    case 'OFFICIAL_SELECTION_PANEL':
      return { title: 'SELECTION COMMITTEE', primary: '#FB923C', secondary: '#FACC15' };
    case 'OFFICIAL_SCHEDULING_PANEL':
      return { title: 'SCHEDULING COMMITTEE', primary: '#22D3EE', secondary: '#14B8A6' };
    case 'OFFICIAL_UMPIRES_PANEL':
      return { title: 'UMPIRES & MATCH REFEREES', primary: '#F472B6', secondary: '#A855F7' };
    case 'OFFICIAL_DISCIPLINARY_PANEL':
      return { title: 'DISCIPLINARY COMMITTEE', primary: '#FB7185', secondary: '#F97316' };
    case 'OFFICIAL_TOURNAMENT_COMMITTEE':
      return { title: 'TOURNAMENT DIRECTOR', primary: '#A78BFA', secondary: '#22D3EE' };
    case 'OFFICIAL_CRICKET_COMMITTEE':
      return { title: 'CRICKET COMMITTEE', primary: '#2DD4BF', secondary: '#38BDF8' };
    case 'OFFICIAL_MEDIA_MANAGER':
      return { title: 'MEDIA & COMMUNICATIONS', primary: '#FB7185', secondary: '#EC4899' };
    case 'OFFICIAL_CRICKET_OPERATIONS':
      return { title: 'CRICKET OPERATIONS', primary: '#38BDF8', secondary: '#10B981' };
    case 'OFFICIAL_EXECUTIVE_MEMBER':
      return { title: 'EXECUTIVE MEMBER', primary: '#C084FC', secondary: '#38BDF8' };
    case 'OFFICIAL_DIGNITARY':
      return { title: 'HONORED GUEST & DIGNITARY', primary: '#FDE047', secondary: '#FB7185' };
    case 'OFFICIAL_COMMITTEE_LINEUP':
      return { title: 'BOARD OFFICIALS LINEUP', primary: '#FACC15', secondary: '#22D3EE' };
    case 'OFFICIAL_COMPETITION_DIRECTOR':
      return { title: 'COMPETITION DIRECTOR', primary: '#FACC15', secondary: '#38BDF8' };
    case 'OFFICIAL_HEAD_OF_OFFICIALS':
      return { title: 'CHIEF SCORER & REFEREE HEAD', primary: '#60A5FA', secondary: '#22D3EE' };
    case 'OFFICIAL_AWARD_PRESENTER':
      return { title: 'AWARD PRESENTER', primary: '#FDE047', secondary: '#F97316' };
    case 'OFFICIAL_CEREMONY':
      return { title: 'OFFICIAL CEREMONY', primary: '#FACC15', secondary: '#34D399' };
    case 'OFFICIAL_APPOINTMENT':
      return { title: 'OFFICIAL APPOINTMENT', primary: '#38BDF8', secondary: '#A78BFA' };
    case 'OFFICIAL_EXECUTIVE_COMMITTEE':
    case 'OFFICIAL_FULL_LEADERSHIP':
      return { title: 'EXECUTIVE COMMITTEE & LEADERSHIP', primary: '#FACC15', secondary: '#22D3EE' };
    default:
      return {
        title: fallbackRole?.toUpperCase() || 'BOARD EXECUTIVE',
        primary: fallbackColor || '#22D3EE',
        secondary: '#FACC15',
      };
  }
}

/**
 * Transparent Cutout Mini Portrait for Group Committee cards
 */
const CommitteeMemberAvatar: React.FC<{
  official: BoardOfficial;
  board?: CricketBoard;
  accent: string;
}> = ({ official, board, accent }) => {
  const rawPhoto = BoardOfficialImageResolver.resolve(official, board);
  const cutout = useSmartCutoutPhoto(rawPhoto || null, 240);
  const src = cutout?.url || rawPhoto;
  const isAlpha = Boolean(cutout?.isCutout);

  return (
    <div className="relative w-14 h-16 shrink-0 flex items-end justify-center overflow-visible">
      {src ? (
        <img
          src={src}
          alt={official.fullName}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain object-bottom bg-transparent select-none"
          style={{
            filter: `drop-shadow(0 0 8px ${accent}66) drop-shadow(0 4px 8px rgba(0,0,0,0.6))`,
            WebkitMaskImage: isAlpha
              ? undefined
              : 'radial-gradient(ellipse 46% 52% at 50% 42%, #000 58%, transparent 98%)',
            maskImage: isAlpha
              ? undefined
              : 'radial-gradient(ellipse 46% 52% at 50% 42%, #000 58%, transparent 98%)',
          }}
        />
      ) : (
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center font-black text-sm text-white backdrop-blur-sm"
          style={{
            background: `${accent}33`,
            border: `1.5px solid ${accent}`,
          }}
        >
          {getInitials(official.fullName)}
        </div>
      )}
    </div>
  );
};

/**
 * Brand-new Transparent, Colorful, High-Contrast Board Officials Broadcast Suite
 * Includes full Board identity details (logo, name, city/country, reg ID, description).
 */
export const BoardOfficialGraphic: React.FC<BoardOfficialGraphicProps> = ({
  type,
  matchState,
  activeGraphic,
  template,
  sponsor,
  broadcastPackage,
}) => {
  const pkg = broadcastPackage || getBroadcastPackage();
  const gt = pkg.graphicsTheme;
  const copy = pkg.copy;
  const gData = activeGraphic?.data || {};
  const textShadow = gt.textShadow;

  // Resolve official details from payload or boardService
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

  // Enforce strict board isolation
  if (gData.boardId && matchState?.boardId && gData.boardId !== matchState.boardId) {
    return null;
  }

  const boardName = gData.boardName || board?.name || 'Cricket Board Administration';
  const boardLogo = gData.boardLogo || board?.logo;
  const boardLocation = [board?.city, board?.region, board?.country].filter(Boolean).join(', ');
  const boardDescription = board?.description?.trim() || '';
  const boardRegNo = board?.registrationNumber?.trim() || '';

  const rawPhotoUrl = BoardOfficialImageResolver.resolve(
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

  // Smart transparent cutout so ONLY the official's subject floats cleanly!
  const cutout = useSmartCutoutPhoto(rawPhotoUrl || null, 420);
  const resolvedPhotoUrl = cutout?.url || rawPhotoUrl;
  const isAlphaCutout = Boolean(cutout?.isCutout);

  const baseRole = getRolePalette(type, official.officialRole, gt.officialAccentA);
  const role = {
    title: type === 'OFFICIAL_AWARD_PRESENTER' ? copy.awardPresenterLabel : baseRole.title,
    primary: gt.officialAccentA,
    secondary: gt.officialAccentB,
  };

  // =========================================================================
  // GROUP VIEW: EXECUTIVE COMMITTEE & FULL LEADERSHIP (Transparent Glass Grid)
  // =========================================================================
  if (type === 'OFFICIAL_EXECUTIVE_COMMITTEE' || type === 'OFFICIAL_FULL_LEADERSHIP') {
    const allBoardOfficials = board ? boardService.getOfficialsByBoardId(board.id) : [];
    const displayList = allBoardOfficials.slice(0, 6);
    const inkPrimary = gt.isLight ? 'text-slate-900' : 'text-white';
    const inkSub = gt.isLight ? 'text-slate-700' : 'text-white/90';
    const inkMuted = gt.isLight ? 'text-slate-600' : 'text-white/75';
    const cardBg = gt.isLight
      ? 'linear-gradient(145deg, rgba(255,255,255,0.92) 0%, rgba(241,245,249,0.88) 100%)'
      : 'linear-gradient(145deg, rgba(255,255,255,0.14) 0%, rgba(10,18,36,0.42) 100%)';

    return (
      <div
        className="pointer-events-none select-none absolute bottom-5 left-1/2 -translate-x-1/2 z-40 w-[96vw] max-w-[980px] flex flex-col gap-2.5"
        role="status"
        aria-label={`${boardName} Executive Committee`}
      >
        {/* Board Header Banner styled by active broadcast package */}
        <div
          className={`bc-chase-enter overflow-hidden backdrop-blur-md px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 ${gt.clipPath ? '' : gt.borderRadiusClass}`}
          style={{
            background: gt.officialGradient,
            border: `1.5px solid ${gt.officialBorder}`,
            clipPath: gt.clipPath,
            boxShadow: `0 16px 40px rgba(0,0,0,0.34), 0 0 26px ${role.primary}38, inset 0 1px 0 rgba(255,255,255,0.35)`,
          }}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            {boardLogo ? (
              <img
                src={boardLogo}
                alt={boardName}
                className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0 bg-transparent"
                style={{ filter: `drop-shadow(0 0 12px ${role.primary}88)` }}
              />
            ) : (
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-slate-950"
                style={{ background: `linear-gradient(135deg, ${role.primary}, ${role.secondary})` }}
              >
                <Shield className="w-6 h-6" />
              </div>
            )}

            <div className="min-w-0">
              <div
                className={`text-[10px] font-black uppercase ${gt.kickerTracking} truncate`}
                style={{ color: role.primary, textShadow }}
              >
                {role.title}
              </div>
              <h2
                className={`text-lg sm:text-2xl ${gt.headingFontClass} uppercase tracking-tight ${inkPrimary} leading-tight truncate`}
                style={{ textShadow }}
              >
                {boardName}
              </h2>
              <div
                className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] sm:text-[11px] font-semibold ${inkSub} mt-0.5`}
                style={{ textShadow }}
              >
                {boardLocation && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 shrink-0" style={{ color: role.primary }} />
                    {boardLocation}
                  </span>
                )}
                {boardRegNo && (
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Hash className="w-3 h-3 shrink-0" style={{ color: role.secondary }} />
                    {boardRegNo}
                  </span>
                )}
                {boardDescription && (
                  <span className={`truncate max-w-[320px] ${inkMuted}`}>
                    {boardDescription}
                  </span>
                )}
              </div>
            </div>
          </div>

          {sponsor?.logoUrl && (
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full shrink-0 border ${gt.isLight ? 'bg-slate-900/5 border-slate-900/15' : 'bg-black/25 border-white/25'}`}>
              <span className={`text-[9px] font-black uppercase tracking-widest ${inkSub}`}>
                Partner
              </span>
              <img src={sponsor.logoUrl} alt={sponsor.name} className="h-5 max-w-[80px] object-contain" />
            </div>
          )}
        </div>

        {/* Separate Floating Package-Themed Official Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {displayList.length > 0 ? (
            displayList.map((off, idx) => (
              <div
                key={off.officialId}
                className={`bc-player-row-in px-3 py-2 flex items-center gap-3 backdrop-blur-md overflow-visible ${gt.clipPath ? '' : gt.borderRadiusClass}`}
                style={{
                  animationDelay: `${0.08 + idx * 0.06}s`,
                  background: cardBg,
                  border: `1px solid ${gt.officialBorder}`,
                  clipPath: gt.clipPath,
                  boxShadow: `0 12px 28px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.28)`,
                }}
              >
                <CommitteeMemberAvatar official={off} board={board} accent={role.primary} />
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-xs sm:text-sm ${gt.headingFontClass} ${inkPrimary} uppercase tracking-tight truncate`}
                    style={{ textShadow }}
                  >
                    {off.fullName}
                  </div>
                  <div
                    className="text-[10px] sm:text-[11px] font-bold truncate"
                    style={{ color: role.primary, textShadow }}
                  >
                    {off.designation || off.officialRole}
                  </div>
                  <div
                    className={`text-[9px] uppercase tracking-wider ${inkMuted} truncate mt-0.5`}
                    style={{ textShadow }}
                  >
                    {off.officialRole}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div
              className={`col-span-full px-5 py-4 text-center text-xs font-bold ${inkSub} backdrop-blur-md ${gt.clipPath ? '' : gt.borderRadiusClass}`}
              style={{
                background: cardBg,
                border: `1px solid ${gt.officialBorder}`,
                textShadow,
              }}
            >
              Official leadership roster syncs automatically from {boardName}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // INDIVIDUAL OFFICIAL SHOWCASE
  // Two separate transparent floating zones:
  //   1) LEFT: Large 3D-flipping transparent cutout portrait with orbiting aura
  //   2) RIGHT: Translucent glass identity card with FULL Board Details
  // =========================================================================
  const corsFallbackMask: React.CSSProperties | undefined = isAlphaCutout
    ? undefined
    : {
        WebkitMaskImage:
          'radial-gradient(ellipse 46% 52% at 50% 42%, #000 58%, rgba(0,0,0,0.82) 76%, transparent 98%)',
        maskImage:
          'radial-gradient(ellipse 46% 52% at 50% 42%, #000 58%, rgba(0,0,0,0.82) 76%, transparent 98%)',
      };

  return (
    <div
      className="pointer-events-none select-none absolute bottom-5 left-1/2 -translate-x-1/2 z-40 w-[96vw] max-w-[920px] flex flex-col sm:flex-row items-center sm:items-end justify-center gap-3 sm:gap-4 overflow-visible"
      role="status"
      aria-label={`${official.fullName} — ${role.title} at ${boardName}`}
    >
      {/* ZONE 1: SEPARATE LARGE TRANSPARENT OFFICIAL PORTRAIT STAGE */}
      <div
        className="relative shrink-0 flex items-end justify-center overflow-visible"
        style={{ perspective: '1000px' }}
      >
        {/* Spinning Role-Colored Aura Arc */}
        <div
          aria-hidden="true"
          className="milestone-aura-orbit pointer-events-none absolute left-1/2 top-[52%] w-[152px] h-[152px] sm:w-[192px] sm:h-[192px] rounded-full opacity-90"
          style={{
            background: `conic-gradient(from 0deg, ${role.primary} 0deg 72deg, transparent 92deg 168deg, ${role.secondary} 188deg 264deg, transparent 284deg 360deg)`,
            WebkitMaskImage:
              'radial-gradient(circle, transparent 58%, #000 62%, #000 68%, transparent 72%)',
            maskImage:
              'radial-gradient(circle, transparent 58%, #000 62%, #000 68%, transparent 72%)',
            filter: `drop-shadow(0 0 14px ${role.primary}AA)`,
          }}
        />

        {/* Expanding Pulse Ring */}
        <div
          aria-hidden="true"
          className="milestone-ring-pulse pointer-events-none absolute left-1/2 top-[54%] -translate-x-1/2 -translate-y-1/2 w-[124px] h-[124px] sm:w-[158px] sm:h-[158px] rounded-full"
          style={{ border: `2px solid ${role.primary}` }}
        />

        <div className="milestone-portrait-flip-in relative overflow-visible">
          <div className="milestone-photo-float relative overflow-visible">
            {resolvedPhotoUrl ? (
              <div className="w-[138px] h-[168px] sm:w-[174px] sm:h-[212px] flex items-end justify-center overflow-visible">
                <img
                  src={resolvedPhotoUrl}
                  alt={official.fullName || 'Board Official'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain object-bottom bg-transparent select-none"
                  style={{
                    ...corsFallbackMask,
                    filter: `drop-shadow(0 0 12px ${role.primary}99) drop-shadow(0 0 22px ${role.secondary}66) drop-shadow(0 12px 20px rgba(0,0,0,0.68))`,
                  }}
                />
              </div>
            ) : (
              <div
                className="w-[122px] h-[122px] sm:w-[148px] sm:h-[148px] rounded-full flex flex-col items-center justify-center backdrop-blur-md"
                style={{
                  background: `radial-gradient(circle at 35% 28%, ${role.primary}44, ${role.secondary}26 70%, transparent 100%)`,
                  border: `2px solid ${role.primary}`,
                  boxShadow: `0 0 28px ${role.primary}88`,
                }}
              >
                <span className="text-4xl font-black text-white" style={{ textShadow }}>
                  {getInitials(official.fullName)}
                </span>
              </div>
            )}

            {/* Ground Glow Disc */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 w-[76%] h-[8px] rounded-full blur-md"
              style={{
                background: `linear-gradient(90deg, transparent, ${role.primary}, ${role.secondary}, transparent)`,
                opacity: 0.9,
              }}
            />
          </div>
        </div>
      </div>

      {/* ZONE 2: SEPARATE TRANSPARENT IDENTITY & FULL BOARD DETAILS DECK */}
      <div
        className={`milestone-stats-slide-in relative flex-1 min-w-0 w-full overflow-hidden backdrop-blur-md ${gt.borderRadiusClass}`}
        style={{
          background: gt.officialGradient,
          clipPath: gt.clipPath,
          border: `1.5px solid ${gt.officialBorder}`,
          boxShadow: gt.shadow,
        }}
      >
        {/* Metallic Foil Light Sweep */}
        <div
          aria-hidden="true"
          className="milestone-foil-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.28) 50%, transparent 100%)',
          }}
        />

        {/* Top Board Identity Ribbon (Logo + Name + Location + Sponsor) */}
        <div
          className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-5 py-2 border-b"
          style={{
            borderColor: gt.dividerColor,
            background: gt.ribbonBg,
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {boardLogo ? (
              <img
                src={boardLogo}
                alt={boardName}
                className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0 bg-transparent"
              />
            ) : (
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: role.primary, color: gt.isLight ? '#FFFFFF' : '#020617' }}
              >
                <Shield className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0 leading-tight">
              <div
                className={`text-xs sm:text-sm truncate ${gt.headingFontClass}`}
                style={{ color: gt.textPrimary, textShadow }}
              >
                {boardName}
              </div>
              {boardLocation && (
                <div
                  className="text-[9px] sm:text-[10px] font-semibold text-white/85 flex items-center gap-1 truncate"
                  style={{ textShadow }}
                >
                  <MapPin className="w-2.5 h-2.5 shrink-0" style={{ color: role.primary }} />
                  <span className="truncate">{boardLocation}</span>
                </div>
              )}
            </div>
          </div>

          {sponsor?.logoUrl && (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/25 border border-white/25 shrink-0">
              <span className="text-[8px] font-black uppercase tracking-widest text-white/80">
                Partner
              </span>
              <img src={sponsor.logoUrl} alt={sponsor.name} className="h-4 max-w-[70px] object-contain" />
            </div>
          )}
        </div>

        {/* Center Official Identity Content */}
        <div className="relative z-10 px-4 sm:px-5 py-3 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-slate-950 shadow-md"
              style={{
                background: `linear-gradient(90deg, ${role.primary}, ${role.secondary})`,
              }}
            >
              <Award className="w-3 h-3 shrink-0" />
              {role.title}
            </span>
            {boardRegNo && (
              <span
                className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold text-white/90 bg-white/10 border border-white/25"
                style={{ textShadow }}
              >
                REG: {boardRegNo}
              </span>
            )}
          </div>

          <h1
            className={`text-2xl sm:text-[32px] leading-none truncate ${gt.headingFontClass}`}
            style={{ color: gt.textPrimary, textShadow }}
          >
            {official.fullName?.trim() || 'Board Official'}
          </h1>

          <div
            className="text-xs sm:text-sm font-black uppercase tracking-wide mt-1 truncate"
            style={{ color: role.primary, textShadow }}
          >
            {official.designation?.trim() || official.officialRole?.trim() || 'Executive Officer'}
          </div>

          {(official.bio?.trim() || boardDescription) && (
            <p
              className="text-[11px] font-medium line-clamp-2 mt-1.5 leading-snug"
              style={{ color: gt.textSecondary, textShadow }}
            >
              {official.bio?.trim() || boardDescription}
            </p>
          )}

          {/* Meta Footer Row: Board Details + Tenure / ID */}
          <div
            className="mt-2.5 pt-2 border-t flex flex-wrap items-center justify-center sm:justify-between gap-x-4 gap-y-1 text-[10px] font-mono font-bold"
            style={{ borderColor: gt.dividerColor, color: gt.textMuted, textShadow }}
          >
            <div className="flex flex-wrap items-center gap-3">
              {official.startDate && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" style={{ color: role.primary }} />
                  Tenure: {official.startDate}
                </span>
              )}
              {official.employeeId && <span>ID: {official.employeeId}</span>}
              {!official.startDate && !official.employeeId && boardDescription && (
                <span className="truncate max-w-[340px]">{boardDescription}</span>
              )}
            </div>
            <span className="uppercase tracking-[0.18em]" style={{ color: role.secondary }}>
              {matchState.homeShortName || matchState.battingTeamShort} VS{' '}
              {matchState.awayShortName || matchState.bowlingTeamShort}
            </span>
          </div>
        </div>

        {/* Vibrant Bottom Accent Beam */}
        <div className="h-[3px] w-full" style={{ background: gt.beamGradient }} />
      </div>
    </div>
  );
};
