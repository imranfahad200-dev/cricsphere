import React, { useState } from 'react';
import {
  Palette,
  Check,
  Sparkles,
  Shield,
  RotateCcw,
  Sun,
  Moon,
  Zap,
  Eye,
  CheckCircle2,
  X,
  Layers,
} from 'lucide-react';
import { useAppTheme } from '../../hooks/useAppTheme';
import { AppThemeId, ThemeDefinition } from '../../types/aiAgentTypes';
import { themeService } from '../../services/themeService';
import { UserAccount } from '../../types';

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

  if (!isOpen) return null;

  const selectedTheme = availableThemes.find((t) => t.id === selectedThemeId) || currentTheme;
  const isCurrentlyActive = currentTheme.id === selectedThemeId;

  const handleApplyTheme = async () => {
    const adminName = user?.name ? `${user.name} (${user.role})` : 'Muhammad Imran (Super Admin)';
    const success = await changeTheme(selectedThemeId, adminName);
    if (success) {
      setFeedbackMessage(`✓ Theme "${selectedTheme.name}" applied across the entire CricSphere application!`);
      setTimeout(() => setFeedbackMessage(null), 4000);
    }
  };

  const handleRollbackToClassic = async () => {
    const adminName = user?.name ? `${user.name} (Rollback)` : 'Admin (Rollback)';
    const success = await changeTheme('classic', adminName);
    if (success) {
      setSelectedThemeId('classic');
      setFeedbackMessage(`✓ Safely rolled back to Classic CricSphere original baseline theme.`);
      setTimeout(() => setFeedbackMessage(null), 4000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
      <div
        className="fixed inset-0"
        onClick={onClose}
      />

      <div className="relative w-full max-w-3xl bg-slate-900 border border-emerald-500/30 rounded-2xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/40 flex items-center justify-center">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                Administrator Global Theme Engine
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono">
                  WCAG AAA Verified
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Single source of truth for application UI tokens. Changes apply globally without affecting scoring or broadcast engines.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Alert */}
        {feedbackMessage && (
          <div className="p-3 bg-emerald-950/80 border-b border-emerald-700/60 text-emerald-200 text-xs flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {feedbackMessage}
            </span>
            <button onClick={() => setFeedbackMessage(null)} className="text-emerald-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Content Body */}
        <div className="overflow-y-auto p-4 space-y-5">
          {/* Architectural Separation Notice */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px]">
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 mt-1 shrink-0" />
              <div>
                <strong className="text-white block">Global App Theme</strong>
                <span className="text-slate-400">Controls menus, cards, dashboards & typography</span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 rounded-full bg-amber-400 mt-1 shrink-0" />
              <div>
                <strong className="text-white block">Scoring Themes</strong>
                <span className="text-slate-400">10 high-contrast themes inside Live Scoring Console</span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 rounded-full bg-rose-400 mt-1 shrink-0" />
              <div>
                <strong className="text-white block">Broadcast Themes</strong>
                <span className="text-slate-400">6 scorebug styles & overlays for OBS / vMix streams</span>
              </div>
            </div>
          </div>

          {/* Theme Grid */}
          <div>
            <div className="text-xs font-bold text-white mb-2 flex items-center justify-between">
              <span>Select Active Global Theme (6 Built-In Directions)</span>
              <span className="text-[11px] text-slate-400 font-normal">Active: <strong className="text-emerald-400">{currentTheme.name}</strong></span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {availableThemes.slice(0, 6).map((thm) => {
                const isSelected = selectedThemeId === thm.id;
                const isActive = currentTheme.id === thm.id;

                return (
                  <div
                    key={thm.id}
                    onClick={() => setSelectedThemeId(thm.id)}
                    className={`relative p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-emerald-400 bg-slate-800/90 shadow-lg ring-1 ring-emerald-400/40'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-850'
                    }`}
                  >
                    {/* Active Badge */}
                    {isActive && (
                      <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        ACTIVE
                      </span>
                    )}

                    {/* Color Swatch Preview */}
                    <div className="flex items-center gap-1.5 mb-2.5">
                      <div
                        className="w-5 h-5 rounded-md border border-slate-700 shadow-sm"
                        style={{ backgroundColor: thm.primaryColor }}
                        title="Primary Color"
                      />
                      <div
                        className="w-5 h-5 rounded-md border border-slate-700 shadow-sm"
                        style={{ backgroundColor: thm.accentColor }}
                        title="Accent Color"
                      />
                      <div
                        className="w-5 h-5 rounded-md border border-slate-700 shadow-sm"
                        style={{ backgroundColor: thm.surfaceColor }}
                        title="Surface Color"
                      />
                      <div
                        className="w-5 h-5 rounded-md border border-slate-700 shadow-sm"
                        style={{ backgroundColor: thm.backgroundColor }}
                        title="Background Color"
                      />
                      <span className="text-[10px] text-slate-400 ml-auto font-mono">
                        {thm.contrastRatio}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-white leading-tight mb-1">{thm.name}</h4>
                    <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">{thm.tagline}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Theme Deep-Dive Details */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <span>Selected: {selectedTheme.name}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    Category: {selectedTheme.category.toUpperCase()}
                  </span>
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">{selectedTheme.description}</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-500 block">Contrast Ratio</span>
                <span className="text-xs font-bold text-emerald-400 font-mono">{selectedTheme.contrastRatio}</span>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800/80 text-[11px] text-slate-300">
              <strong className="text-emerald-400 block mb-0.5">Research & Ergonomics Basis:</strong>
              {selectedTheme.researchBasis}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3.5 border-t border-slate-800 bg-slate-950 flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={handleRollbackToClassic}
            disabled={isApplying}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition border border-slate-700"
            title="Rollback instantly to original CricSphere Classic theme"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span>Rollback to Classic Baseline</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              onClick={handleApplyTheme}
              disabled={isApplying || isCurrentlyActive}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl font-bold text-xs shadow-md transition ${
                isCurrentlyActive
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800 cursor-default'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isCurrentlyActive ? 'Theme Active' : isApplying ? 'Applying...' : 'Apply Global Theme'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
