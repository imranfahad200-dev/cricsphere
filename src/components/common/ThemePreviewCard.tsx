import React from 'react';
import { ThemeDefinition } from '../../types/aiAgentTypes';
import { Check, Moon, Sun } from 'lucide-react';

interface ThemePreviewCardProps {
  theme: ThemeDefinition;
  isActive: boolean;
  isSelected?: boolean;
  isBusy?: boolean;
  onClick: () => void;
  actionLabel?: string;
}

export const ThemePreviewCard: React.FC<ThemePreviewCardProps> = ({
  theme,
  isActive,
  isSelected = false,
  isBusy = false,
  onClick,
  actionLabel,
}) => {
  const highlighted = isSelected || isActive;

  return (
    <button
      type="button"
      disabled={isBusy}
      onClick={onClick}
      className={`group text-left w-full p-3 rounded-2xl border transition-all flex flex-col gap-3 cursor-pointer disabled:opacity-65 ${
        highlighted
          ? 'border-emerald-500 ring-2 ring-emerald-500/25 bg-[var(--cs-surface)]'
          : 'border-[var(--cs-border)] hover:border-[var(--cs-border-strong)] bg-[var(--cs-surface)]'
      }`}
    >
      {/* Live Mini App Interface Preview (locked to this specific theme's exact palette & radius) */}
      <div
        className="w-full p-2.5 overflow-hidden border transition-transform group-hover:scale-[1.01]"
        style={{
          backgroundColor: theme.backgroundColor,
          borderColor: theme.borderColor,
          borderRadius: theme.radiusCard,
        }}
      >
        {/* Mini Header + Active Tab */}
        <div
          className="px-2 py-1.5 mb-2 border flex items-center justify-between gap-1.5"
          style={{
            backgroundColor: theme.surfaceColor,
            borderColor: theme.borderColor,
            borderRadius: theme.radiusControl,
          }}
        >
          <span
            className="text-[9px] font-extrabold tracking-tight"
            style={{ color: theme.textColor }}
          >
            CricSphere
          </span>
          <div className="flex items-center gap-1">
            <span
              className="px-1.5 py-0.5 text-[8px] font-bold"
              style={{
                backgroundColor: theme.primaryColor,
                color: theme.primaryTextColor || '#ffffff',
                borderRadius: theme.radiusControl,
              }}
            >
              Home
            </span>
            <span
              className="px-1.5 py-0.5 text-[8px] font-semibold"
              style={{ color: theme.secondaryTextColor }}
            >
              Matches
            </span>
            <span
              className="px-1.5 py-0.5 text-[8px] font-semibold"
              style={{ color: theme.textSubtleColor || theme.secondaryTextColor }}
            >
              Boards
            </span>
          </div>
        </div>

        {/* Mini Content Card */}
        <div
          className="p-2.5 border space-y-1.5"
          style={{
            backgroundColor: theme.surfaceColor,
            borderColor: theme.borderColor,
            borderRadius: theme.radiusControl,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[10px] font-bold truncate"
              style={{
                color: theme.textColor,
                fontFamily: theme.fontDisplayStyle || undefined,
              }}
            >
              Final Scorecard
            </span>
            <span
              className="text-[9px] font-mono font-bold shrink-0"
              style={{ color: theme.primaryColor }}
            >
              184/5
            </span>
          </div>
          <div
            className="text-[8.5px] leading-tight"
            style={{ color: theme.secondaryTextColor }}
          >
            Clear wording &amp; crisp labels on every tab
          </div>
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1">
              <span
                className="w-3 h-3 rounded-full border"
                style={{
                  backgroundColor: theme.primaryColor,
                  borderColor: theme.borderColor,
                }}
              />
              <span
                className="w-3 h-3 rounded-full border"
                style={{
                  backgroundColor: theme.accentColor,
                  borderColor: theme.borderColor,
                }}
              />
              <span
                className="w-3 h-3 rounded-full border"
                style={{
                  backgroundColor: theme.surfaceElevatedColor || theme.surfaceColor,
                  borderColor: theme.borderColor,
                }}
              />
            </div>
            <span
              className="px-2 py-0.5 text-[8px] font-bold"
              style={{
                backgroundColor: theme.primaryColor,
                color: theme.primaryTextColor || '#ffffff',
                borderRadius: theme.radiusControl,
              }}
            >
              Open
            </span>
          </div>
        </div>
      </div>

      {/* Theme Metadata */}
      <div className="space-y-1 px-0.5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--cs-text)] truncate">
              {theme.name}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--cs-text-muted)] shrink-0">
              {theme.category === 'light' ? (
                <Sun className="w-3 h-3" />
              ) : (
                <Moon className="w-3 h-3" />
              )}
              <span>{theme.category === 'light' ? 'Light' : 'Dark'}</span>
            </span>
          </div>
          <p className="text-[11px] text-[var(--cs-text-secondary)] mt-0.5 line-clamp-2">
            {theme.tagline}
          </p>
        </div>

        <div className="pt-2 mt-1 border-t border-[var(--cs-border)] flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[var(--cs-text-muted)] font-mono tabular-nums">
            {theme.designStyle} · {theme.contrastRatio}
          </span>
          <span
            className={`font-bold inline-flex items-center gap-1 whitespace-nowrap ${
              isActive ? 'text-[var(--cs-accent)]' : 'text-[var(--cs-text)]'
            }`}
          >
            {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
            <span>
              {isBusy
                ? 'Applying...'
                : actionLabel
                ? actionLabel
                : isActive
                ? 'Active'
                : 'Select'}
            </span>
          </span>
        </div>
      </div>
    </button>
  );
};
