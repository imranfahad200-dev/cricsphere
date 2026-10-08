import React, { useState } from 'react';
import { CricketMatch, BroadcastOverlayConfig } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { authService } from '../services/authService';
import {
  Radio,
  Tv,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  Eye,
  Shield,
  Layers,
  Palette,
  Award,
  X,
  HelpCircle,
} from 'lucide-react';

interface BroadcastOverlayModalProps {
  match: CricketMatch;
  isOpen: boolean;
  onClose: () => void;
  onOverlayUpdated?: (updatedConfig: BroadcastOverlayConfig) => void;
}

export const BroadcastOverlayModal: React.FC<BroadcastOverlayModalProps> = ({
  match,
  isOpen,
  onClose,
  onOverlayUpdated,
}) => {
  const currentUser = authService.getUser();
  const isAdminOrOwner =
    currentUser?.role === 'admin' ||
    currentUser?.role === 'super_admin' ||
    currentUser?.id === match.ownerId ||
    currentUser?.id === match.createdBy;

  const existingConfig = match.broadcastOverlay;

  const [layoutStyle, setLayoutStyle] = useState<
    'lower_third' | 'top_bar' | 'compact_bug' | 'premium' | 'minimal' | 'vertical_safe' | 'ticker'
  >(
    (existingConfig?.layoutStyle as any) || 'lower_third'
  );
  const [theme, setTheme] = useState<string>(
    existingConfig?.theme || 'cricsphere_modern'
  );
  const [showSponsor, setShowSponsor] = useState<boolean>(existingConfig?.showSponsor ?? true);
  const [sponsorName, setSponsorName] = useState<string>(
    existingConfig?.sponsorName || match.tournamentName || 'CricSphere Premier'
  );
  const [isEnabled, setIsEnabled] = useState<boolean>(existingConfig?.enabled ?? true);
  const [copied, setCopied] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const token = existingConfig?.token || '';
  const broadcastUrl = `${origin}/?view=broadcast_overlay&matchId=${encodeURIComponent(
    match.id
  )}${token ? `&token=${encodeURIComponent(token)}` : ''}&layout=${layoutStyle}&theme=${theme}`;

  const handleGenerateOrUpdate = () => {
    try {
      setStatusMsg(null);
      const updated = cricketEngine.updateBroadcastOverlayConfig(match.id, {
        enabled: isEnabled,
        layoutStyle,
        theme,
        showSponsor,
        sponsorName,
      });
      onOverlayUpdated?.(updated);
      setStatusMsg({ type: 'success', text: 'Broadcast Overlay configuration saved!' });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to update configuration' });
    }
  };

  const handleRegenerateToken = () => {
    try {
      setStatusMsg(null);
      const updated = cricketEngine.generateBroadcastOverlayToken(match.id, {
        layoutStyle,
        theme,
        showSponsor,
        sponsorName,
      });
      onOverlayUpdated?.(updated);
      setStatusMsg({ type: 'success', text: 'Fresh secure broadcast token generated!' });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to regenerate token' });
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(broadcastUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
    }
  };

  const handleOpenPreview = () => {
    window.open(broadcastUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-2xl p-6 text-white shadow-2xl space-y-5 my-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
              <Tv className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Live Broadcast Overlay System
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold border border-emerald-500/30 uppercase">
                  Prism / OBS Ready
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Admin-controlled, read-only scoreboard graphics for live video broadcasts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Security / Role Notification */}
        {!isAdminOrOwner && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2.5">
            <Shield className="w-4 h-4 flex-shrink-0 text-amber-400" />
            <span>
              <strong>Read-Only Mode:</strong> Only administrators or the match organizer can regenerate security tokens or alter broadcast settings.
            </span>
          </div>
        )}

        {statusMsg && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold ${
              statusMsg.type === 'success'
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border border-rose-500/30 text-rose-300'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* Broadcast URL Box */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
              Public Browser Source URL
            </label>
            <span className="text-[11px] text-slate-500">Auto-refreshes every 2s</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-300 select-all truncate">
              {broadcastUrl}
            </div>
            <button
              onClick={handleCopyUrl}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied!' : 'Copy URL'}
            </button>
            <button
              onClick={handleOpenPreview}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
              title="Open Overlay in New Tab"
            >
              <ExternalLink className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Layout Style Selector */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            Scoreboard Graphic Layout
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { id: 'lower_third', name: 'Main Lower Third', desc: 'Dual-pod broadcast overlay' },
              { id: 'compact_bug', name: 'Compact Corner Bug', desc: 'Mobile/minimal bug widget' },
              { id: 'ticker', name: 'Score Ticker', desc: 'Full-width bottom score ticker' },
              { id: 'top_bar', name: 'Top Ribbon Bar', desc: 'Sleek top score ribbon' },
            ].map((item) => (
              <button
                key={item.id}
                disabled={!isAdminOrOwner}
                onClick={() => {
                  setLayoutStyle(item.id as any);
                }}
                className={`p-3 rounded-xl border text-left transition ${
                  layoutStyle === item.id
                    ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-md ring-1 ring-indigo-500'
                    : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <p className="font-bold text-xs">{item.name}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* CricSphere 6 Original Themes */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-purple-400" />
            CricSphere Broadcast Theme (Original Broadcast Standards)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {[
              { id: 'cricsphere_classic', name: 'CricSphere Classic', desc: 'Navy sapphire & gold' },
              { id: 'cricsphere_modern', name: 'CricSphere Modern', desc: 'Midnight slate & cyan neon' },
              { id: 'cricsphere_glass', name: 'CricSphere Glass', desc: 'Frosted glassmorphic sheen' },
              { id: 'cricsphere_bold', name: 'CricSphere Bold', desc: 'High-contrast athletic energy' },
              { id: 'cricsphere_premium', name: 'CricSphere Premium', desc: 'Obsidian & champagne gold' },
              { id: 'cricsphere_cricket', name: 'CricSphere Cricket', desc: 'Heritage turf & seam leather' },
            ].map((item) => (
              <button
                key={item.id}
                disabled={!isAdminOrOwner}
                onClick={() => setTheme(item.id)}
                className={`p-2.5 rounded-xl border text-left transition ${
                  theme === item.id
                    ? 'bg-purple-600/25 border-purple-400 text-white ring-1 ring-purple-400'
                    : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <p className="font-bold text-xs">{item.name}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Sponsor & Ticker Branding */}
        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              Sponsor / Tournament Badge
            </span>
            <label className="flex items-center gap-2 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={showSponsor}
                onChange={(e) => setShowSponsor(e.target.checked)}
                disabled={!isAdminOrOwner}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-0 bg-slate-800 border-slate-700"
              />
              <span className="text-slate-400 font-semibold">Show on Overlay</span>
            </label>
          </div>
          {showSponsor && (
            <input
              type="text"
              value={sponsorName}
              onChange={(e) => setSponsorName(e.target.value)}
              disabled={!isAdminOrOwner}
              placeholder="e.g. Presented by CricSphere Premier League"
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white"
            />
          )}
        </div>

        {/* Streaming Software Setup Guide Accordion */}
        <div className="border border-slate-800 rounded-xl overflow-hidden">
          <button
            onClick={() => setShowInstructions(!showInstructions)}
            className="w-full p-3 bg-slate-800/50 hover:bg-slate-800 text-left text-xs font-bold text-slate-300 flex items-center justify-between transition"
          >
            <span className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-sky-400" />
              How to add this to Prism Live Studio / OBS Studio / vMix
            </span>
            <span className="text-slate-500 text-[11px]">{showInstructions ? 'Hide' : 'Show Instructions'}</span>
          </button>
          {showInstructions && (
            <div className="p-4 bg-slate-950 text-xs text-slate-400 space-y-2.5 border-t border-slate-800 leading-relaxed">
              <p>
                <strong>1. In Prism Live Studio or OBS Studio:</strong> Click <code className="text-sky-300">+ Add Source</code> &rarr; select <strong>Browser</strong> (Browser Source).
              </p>
              <p>
                <strong>2. Paste URL:</strong> Copy the Public Browser Source URL above and paste it into the <strong>URL</strong> field.
              </p>
              <p>
                <strong>3. Recommended Resolution:</strong> Set Width to <code className="text-emerald-300 font-mono">1920</code> and Height to <code className="text-emerald-300 font-mono">1080</code>.
              </p>
              <p>
                <strong>4. Custom CSS:</strong> Clear any default background styling if prompted. The transparent overlay will automatically blend directly over your live camera feed!
              </p>
              <p>
                <strong>5. Real-Time Updates:</strong> As scorers enter balls, wickets, boundaries, or changes in CricSphere, the broadcast overlay updates automatically without requiring a browser refresh.
              </p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          {isAdminOrOwner && (
            <button
              onClick={handleRegenerateToken}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition"
              title="Regenerate Token (Revokes old broadcast links)"
            >
              <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
              Regenerate Token
            </button>
          )}
          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-400 hover:text-white text-xs font-semibold transition"
            >
              Close
            </button>
            {isAdminOrOwner && (
              <button
                onClick={handleGenerateOrUpdate}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg transition"
              >
                Save Settings
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
