import React, { useEffect, useState } from 'react';
import {
  Palette,
  Check,
  RotateCcw,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useAppTheme } from '../../hooks/useAppTheme';
import { AppThemeId } from '../../types/aiAgentTypes';
import { DEFAULT_THEME_ID, themeService } from '../../services/themeService';
import { UserAccount } from '../../types';
import { ThemePreviewCard } from './ThemePreviewCard';

interface AdminThemeManagerModalProps {
  user: UserAccount | null;
  isOpen: boolean;
  onClose: () => void;
}

export const AdminThemeManagerModal: React.FC<AdminThemeManagerModalProps> = ({
  user,
  isOpen,
  onClose,
}) => {
  const { theme: currentTheme, availableThemes, changeTheme, isApplying } = useAppTheme();
  const [selectedThemeId, setSelectedThemeId] = useState<AppThemeId>(currentTheme.id);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedThemeId(currentTheme.id);
    }
  }, [isOpen, currentTheme.id]);

  if (!isOpen) return null;

  const selectedTheme = availableThemes.find((t) => t.id === selectedThemeId) || currentTheme;
  const isCurrentlyActive = currentTheme.id === selectedThemeId;

  const handleApplyTheme = async () => {
    const adminName = user?.name ? `${user.name} (${user.role})` : 'CricSphere Administrator';
    const success = await changeTheme(selectedThemeId, adminName);
    if (success) {
      const sync = themeService.getLastSyncStatus();
      const scopeNote =
        sync.savedOnServer && sync.savedInCloud
          ? 'Saved globally & in cloud — stays default after updates and logout.'
          : sync.savedOnServer
          ? 'Saved on server & this device — stays default after updates and logout.'
          : 'Saved on this device — stays active after updates and logout.';
      setFeedbackMessage(`"${selectedTheme.name}" is now the default theme. ${scopeNote}`);
      setTimeout(() => setFeedbackMessage(null), 5000);
    }
  };

  const handleResetDefault = async () => {
    const adminName = user?.name ? `${user.name} (Reset)` : 'Admin (Reset)';
    const success = await changeTheme(DEFAULT_THEME_ID, adminName);
    if (success) {
      setSelectedThemeId(DEFAULT_THEME_ID);
      setFeedbackMessage('Default theme set back to Obsidian Arena.');
      setTimeout(() => setFeedbackMessage(null), 4000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-4xl cs-panel border rounded-2xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[var(--cs-border)] bg-[var(--cs-surface-2)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-[var(--cs-accent)] text-[var(--cs-accent-ink)]">
              <Palette className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-[var(--cs-text)] truncate">
                App Theme Studio
              </h2>
              <p className="text-xs text-[var(--cs-text-secondary)] truncate">
                6 distinct high-contrast themes (3 Light · 3 Dark). Changes apply to every tab and label instantly.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[var(--cs-text-muted)] hover:text-[var(--cs-text)] hover:bg-[var(--cs-surface)] transition cursor-pointer"
            aria-label="Close theme studio"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Banner */}
        {feedbackMessage && (
          <div
            className="px-4 py-2.5 border-b text-xs flex items-center justify-between"
            style={{
              backgroundColor: currentTheme.category === 'light' ? '#ecfdf5' : '#022c22',
              borderColor: currentTheme.category === 'light' ? '#6ee7b7' : '#065f46',
              color: currentTheme.category === 'light' ? '#065f46' : '#a7f3d0',
            }}
          >
            <span className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {feedbackMessage}
            </span>
            <button
              type="button"
              onClick={() => setFeedbackMessage(null)}
              className="opacity-80 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Theme Grid */}
        <div className="overflow-y-auto p-4 sm:p-5 space-y-5 bg-[var(--cs-bg)]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[var(--cs-text)]">
              Choose a Global Theme ({availableThemes.length} Designs)
            </span>
            <span className="text-[var(--cs-text-secondary)]">
              Active:{' '}
              <strong className="text-[var(--cs-accent)]">{currentTheme.name}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {availableThemes.map((thm) => (
              <ThemePreviewCard
                key={thm.id}
                theme={thm}
                isActive={currentTheme.id === thm.id}
                isSelected={selectedThemeId === thm.id}
                onClick={() => setSelectedThemeId(thm.id)}
              />
            ))}
          </div>

          {/* Selected Theme Live Readability Preview */}
          <div
            className="p-4 rounded-xl border space-y-3"
            style={{
              backgroundColor: selectedTheme.backgroundColor,
              borderColor: selectedTheme.borderColor,
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold" style={{ color: selectedTheme.textColor }}>
                  {selectedTheme.name}
                  <span className="ml-2 text-xs font-normal" style={{ color: selectedTheme.textSubtleColor || selectedTheme.secondaryTextColor }}>
                    · {selectedTheme.designStyle} · {selectedTheme.category === 'light' ? 'Light Mode' : 'Dark Mode'}
                  </span>
                </h4>
                {selectedTheme.nameUrdu && (
                  <p dir="rtl" className="text-xs font-semibold mt-0.5 text-right sm:text-left" style={{ color: selectedTheme.primaryColor }}>
                    {selectedTheme.nameUrdu}
                  </p>
                )}
              </div>
              <span
                className="px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border"
                style={{
                  backgroundColor: selectedTheme.surfaceColor,
                  borderColor: selectedTheme.borderColor,
                  color: selectedTheme.primaryColor,
                }}
              >
                Contrast {selectedTheme.contrastRatio}
              </span>
            </div>

            <div
              className="p-3.5 rounded-xl border space-y-2.5"
              style={{
                backgroundColor: selectedTheme.surfaceColor,
                borderColor: selectedTheme.borderColor,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold" style={{ color: selectedTheme.textColor }}>
                    Live Contrast Preview · User &amp; Admin Readability
                  </div>
                  <div className="text-[11px]" style={{ color: selectedTheme.secondaryTextColor }}>
                    {selectedTheme.description}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="px-2.5 py-1 text-[11px] font-bold border"
                    style={{
                      backgroundColor: selectedTheme.category === 'light' ? '#fffbeb' : '#451a03',
                      borderColor: selectedTheme.category === 'light' ? '#fcd34d' : '#b45309',
                      color: selectedTheme.category === 'light' ? '#92400e' : '#fde68a',
                      borderRadius: selectedTheme.radiusControl,
                    }}
                  >
                    Pending Verification
                  </span>
                  <span
                    className="px-3 py-1 text-[11px] font-bold"
                    style={{
                      backgroundColor: selectedTheme.primaryColor,
                      color: selectedTheme.primaryTextColor || '#ffffff',
                      borderRadius: selectedTheme.radiusControl,
                    }}
                  >
                    Primary Action
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div
                  className="px-3 py-2 text-[11px] border"
                  style={{
                    backgroundColor: selectedTheme.surfaceElevatedColor || selectedTheme.surfaceColor,
                    borderColor: selectedTheme.borderColor,
                    color: selectedTheme.textColor,
                    borderRadius: selectedTheme.radiusControl,
                  }}
                >
                  Sample Input: Match Link Ready
                </div>
                <div
                  className="px-3 py-2 text-[11px] border flex items-center justify-between"
                  style={{
                    backgroundColor: selectedTheme.surfaceElevatedColor || selectedTheme.surfaceColor,
                    borderColor: selectedTheme.borderColor,
                    color: selectedTheme.textSubtleColor || selectedTheme.secondaryTextColor,
                    borderRadius: selectedTheme.radiusControl,
                  }}
                >
                  <span>Muted label &amp; secondary text</span>
                  <strong style={{ color: selectedTheme.accentColor }}>Clear</strong>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: selectedTheme.textSubtleColor || selectedTheme.secondaryTextColor }}>
                {selectedTheme.researchBasis}
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3.5 sm:p-4 border-t border-[var(--cs-border)] bg-[var(--cs-surface)] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleResetDefault}
            disabled={isApplying || currentTheme.id === DEFAULT_THEME_ID}
            className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--cs-border)] bg-[var(--cs-surface-2)] hover:border-[var(--cs-border-strong)] text-[var(--cs-text)] text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleApplyTheme}
              disabled={isApplying || isCurrentlyActive}
              className="min-h-[40px] flex items-center gap-1.5 px-5 py-2 cs-btn-primary text-xs disabled:opacity-60 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>
                {isCurrentlyActive
                  ? 'Theme Active'
                  : isApplying
                  ? 'Applying...'
                  : 'Apply Theme'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
