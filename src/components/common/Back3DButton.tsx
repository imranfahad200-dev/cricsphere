import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface Back3DButtonProps {
  onClick: () => void;
  label?: string;
  title?: string;
  size?: 'md' | 'sm';
  className?: string;
}

export const Back3DButton: React.FC<Back3DButtonProps> = ({
  onClick,
  label = 'Back',
  title = 'Go back to previous page · پچھلے صفحے پر واپس جائیں',
  size = 'md',
  className = '',
}) => {
  const isSmall = size === 'sm';

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={label}
      className={`group relative inline-flex items-center gap-2 rounded-xl select-none cursor-pointer whitespace-nowrap shrink-0
        bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900
        border-t border-t-white/25 border-x border-x-slate-600/80 border-b-[4px] border-b-slate-950
        shadow-[0_6px_14px_rgba(2,6,23,0.7),inset_0_1px_0_rgba(255,255,255,0.2)]
        hover:from-slate-600 hover:via-slate-700 hover:to-slate-850
        hover:-translate-y-0.5 hover:shadow-[0_8px_18px_rgba(16,185,129,0.22),inset_0_1px_0_rgba(255,255,255,0.28)]
        active:translate-y-[3px] active:border-b-[1px] active:shadow-[0_2px_4px_rgba(2,6,23,0.75)]
        transition-all duration-150
        ${isSmall ? 'min-h-[36px] px-2.5 py-1 text-[11px]' : 'min-h-[44px] px-3.5 py-1.5 text-xs'}
        font-black tracking-wide text-slate-100 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`flex items-center justify-center rounded-lg shrink-0
          bg-gradient-to-b from-emerald-400 to-emerald-600
          border-t border-t-emerald-200/80 border-b-[2px] border-b-emerald-950
          shadow-[0_2px_6px_rgba(16,185,129,0.45),inset_0_1px_0_rgba(255,255,255,0.45)]
          text-slate-950 transition-transform duration-150 group-hover:-translate-x-0.5
          ${isSmall ? 'w-5 h-5' : 'w-6 h-6'}`}
      >
        <ArrowLeft className={isSmall ? 'w-3 h-3 stroke-[2.75]' : 'w-3.5 h-3.5 stroke-[2.75]'} />
      </span>
      <span className="leading-none">{label}</span>
    </button>
  );
};
