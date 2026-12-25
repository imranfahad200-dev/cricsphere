import React, { useEffect, useState } from 'react';
import { ShieldCheck, Building } from 'lucide-react';
import { UserAccount } from '../../types';
import { boardService } from '../../services/boardService';

export interface UserOfficialAppointment {
  boardId: string;
  boardName: string;
  boardLogo?: string;
  roleLabel: string;
}

export function useUserBoardOfficialAppointments(
  user: UserAccount | null
): UserOfficialAppointment[] {
  const [appointments, setAppointments] = useState<UserOfficialAppointment[]>(() =>
    boardService.getUserOfficialAppointments(user).map((a) => ({
      boardId: a.boardId,
      boardName: a.boardName,
      boardLogo: a.boardLogo,
      roleLabel: a.roleLabel,
    }))
  );

  useEffect(() => {
    const sync = () => {
      setAppointments(
        boardService.getUserOfficialAppointments(user).map((a) => ({
          boardId: a.boardId,
          boardName: a.boardName,
          boardLogo: a.boardLogo,
          roleLabel: a.roleLabel,
        }))
      );
    };
    sync();
    const unsub = boardService.subscribe(sync);
    return () => unsub();
  }, [user?.id, user?.email, user?.localMobile, user?.phone]);

  return appointments;
}

interface BoardOfficialBadgesProps {
  user: UserAccount | null;
  variant?: 'hero' | 'profile' | 'compact';
  onSelectBoard?: (boardId: string) => void;
  className?: string;
}

export const BoardOfficialBadges: React.FC<BoardOfficialBadgesProps> = ({
  user,
  variant = 'profile',
  onSelectBoard,
  className = '',
}) => {
  const appointments = useUserBoardOfficialAppointments(user);

  if (!user || appointments.length === 0) return null;

  if (variant === 'compact') {
    return (
      <div className={`flex flex-col gap-1 ${className}`}>
        {appointments.map((appt) => (
          <button
            key={`${appt.boardId}-${appt.roleLabel}`}
            type="button"
            onClick={() => onSelectBoard?.(appt.boardId)}
            className="w-full flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gradient-to-r from-amber-500/20 via-amber-400/15 to-emerald-500/20 border border-amber-400/45 text-left hover:border-amber-300 transition cursor-pointer"
          >
            {appt.boardLogo ? (
              <img
                src={appt.boardLogo}
                alt={appt.boardName}
                referrerPolicy="no-referrer"
                className="w-4 h-4 rounded-full object-cover border border-amber-300/60 shrink-0"
              />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            )}
            <span className="min-w-0 flex-1 truncate text-[10px] leading-tight">
              <strong className="text-amber-200 font-black uppercase">{appt.roleLabel}</strong>
              <span className="text-slate-300"> · {appt.boardName}</span>
            </span>
          </button>
        ))}
      </div>
    );
  }

  if (variant === 'hero') {
    return (
      <div className={`flex flex-wrap items-center gap-2 pt-1.5 ${className}`}>
        {appointments.map((appt) => (
          <button
            key={`${appt.boardId}-${appt.roleLabel}`}
            type="button"
            onClick={() => onSelectBoard?.(appt.boardId)}
            title={`Open ${appt.boardName}`}
            className="group inline-flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-emerald-500/25 border border-amber-300/60 shadow-[0_6px_22px_rgba(245,158,11,0.28)] backdrop-blur-md hover:border-amber-200 hover:-translate-y-[1px] transition-all cursor-pointer max-w-full"
          >
            <span className="relative flex items-center justify-center w-7 h-7 rounded-full bg-slate-950 border border-amber-300/80 shrink-0 overflow-hidden shadow">
              {appt.boardLogo ? (
                <img
                  src={appt.boardLogo}
                  alt={appt.boardName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Building className="w-3.5 h-3.5 text-amber-300" />
              )}
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-amber-400 border border-slate-950 flex items-center justify-center">
                <ShieldCheck className="w-2 h-2 text-slate-950 stroke-[3]" />
              </span>
            </span>
            <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0 min-w-0 text-left">
              <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-amber-200">
                {appt.roleLabel}
              </span>
              <span className="text-amber-300/70 text-[10px]">•</span>
              <span className="text-[11px] sm:text-xs font-bold text-white truncate max-w-[200px] sm:max-w-[260px]">
                {appt.boardName}
              </span>
            </span>
            <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 group-hover:scale-110 transition-transform" />
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 mt-1.5 ${className}`}>
      {appointments.map((appt) => (
        <button
          key={`${appt.boardId}-${appt.roleLabel}`}
          type="button"
          onClick={() => onSelectBoard?.(appt.boardId)}
          title={`View ${appt.boardName}`}
          className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-gradient-to-r from-amber-500/20 via-amber-400/15 to-emerald-500/20 border border-amber-400/55 shadow-md shadow-amber-900/25 hover:border-amber-300 transition cursor-pointer max-w-full"
        >
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-slate-950 border border-amber-300/70 shrink-0 overflow-hidden">
            {appt.boardLogo ? (
              <img
                src={appt.boardLogo}
                alt={appt.boardName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <ShieldCheck className="w-3 h-3 text-amber-300" />
            )}
          </span>
          <span className="text-[11px] font-black uppercase tracking-wide text-amber-200 whitespace-nowrap">
            {appt.roleLabel}
          </span>
          <span className="text-amber-300/60 text-[10px]">|</span>
          <span className="text-[11px] font-bold text-white truncate max-w-[180px]">
            {appt.boardName}
          </span>
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
        </button>
      ))}
    </div>
  );
};
