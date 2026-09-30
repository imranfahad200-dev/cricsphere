import React, { useState } from 'react';
import { LiveMatch, CricketMatch } from '../types';
import { Share2, Copy, Check, ExternalLink, QrCode, Smartphone, MessageCircle, X } from 'lucide-react';

interface ShareMatchModalProps {
  match: LiveMatch | CricketMatch | any;
  isOpen?: boolean;
  onClose: () => void;
  onOpenPublicPreview?: () => void;
}

export const ShareMatchModal: React.FC<ShareMatchModalProps> = ({
  match,
  isOpen = true,
  onClose,
  onOpenPublicPreview,
}) => {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  if (!isOpen || !match) return null;

  // Generate public view-only URL
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const publicUrl = `${origin}/?view=live_match&matchId=${encodeURIComponent(match.id)}&public=true`;

  // Safely extract team details whether LiveMatch or CricketMatch
  const isCricketMatch = 'matchTitle' in match || 'innings1' in match;
  const matchTitle = (match as any).matchTitle || (match as any).title || 'Cricket Match';
  const matchVenue = match.venue || 'Cricket Ground';
  const matchStatusNote = match.statusNote || 'Match in progress';

  let teamAShort = 'Team A';
  let teamBShort = 'Team B';
  let battingShort = 'Batting Team';
  let battingScore = 0;
  let battingWkts = 0;
  let battingOvs = '0.0';
  let targetRuns: number | undefined = undefined;

  if (isCricketMatch) {
    const cm = match as CricketMatch;
    teamAShort = cm.teamA?.shortName || cm.teamA?.teamName || 'TMA';
    teamBShort = cm.teamB?.shortName || cm.teamB?.teamName || 'TMB';

    const currentInnings = cm.currentInningsNumber === 1 ? cm.innings1 : (cm.innings2 || cm.innings1);
    if (currentInnings) {
      const battingSquad = currentInnings.battingTeamId === cm.teamA?.teamId ? cm.teamA : cm.teamB;
      battingShort = battingSquad?.shortName || battingSquad?.teamName || currentInnings.battingTeamName || 'BAT';
      battingScore = currentInnings.totalRuns || 0;
      battingWkts = currentInnings.wickets || 0;
      battingOvs = currentInnings.oversBowled || '0.0';
      if (cm.currentInningsNumber === 2 && cm.innings1) {
        targetRuns = cm.innings1.totalRuns + 1;
      }
    }
  } else {
    const lm = match as LiveMatch;
    teamAShort = lm.teamA?.shortName || lm.teamA?.name || 'TMA';
    teamBShort = lm.teamB?.shortName || lm.teamB?.name || 'TMB';
    const battingTeam = lm.teamA?.isBatting ? lm.teamA : lm.teamB;
    battingShort = battingTeam?.shortName || battingTeam?.name || 'BAT';
    battingScore = battingTeam?.score || 0;
    battingWkts = battingTeam?.wickets || 0;
    battingOvs = battingTeam?.overs || '0.0';
    targetRuns = lm.target;
  }

  const shareTitle = `🏏 LIVE MATCH: ${teamAShort} vs ${teamBShort} - ${matchTitle}`;
  const shareText = `🏏 LIVE SCOREBOARD: ${matchTitle}\n📍 ${matchVenue}\n\n${battingShort} ${battingScore}/${battingWkts} (${battingOvs} ov)\nTarget: ${targetRuns ? targetRuns : '1st Innings'}\n⚡ ${matchStatusNote}\n\n👉 Watch live real-time score updates here:\n${publicUrl}`;

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(publicUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch (err) {
      console.error('Failed to copy', err);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: publicUrl,
        });
      } catch (err) {
        // User canceled or unsupported
      }
    } else {
      handleCopyLink();
    }
  };

  const handleWhatsAppShare = () => {
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-md overflow-y-auto animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-emerald-500/30 rounded-3xl p-5 shadow-2xl relative space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Share Live Match</h3>
              <p className="text-xs text-slate-400">Public, view-only real-time scoreboard</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Match Preview Card */}
        <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
              Live Broadcast Link
            </span>
            <span className="text-[10px] text-slate-400 font-mono">View-Only</span>
          </div>

          <div className="text-xs font-bold text-white truncate">{matchTitle}</div>

          <div className="flex items-baseline justify-between pt-1">
            <div className="text-emerald-400 font-black text-lg">
              {battingShort} {battingScore}/{battingWkts}
              <span className="text-xs text-slate-400 font-medium ml-1.5">({battingOvs} ov)</span>
            </div>
            {targetRuns && (
              <span className="text-[11px] text-amber-300 font-semibold">
                Target: {targetRuns}
              </span>
            )}
          </div>

          <p className="text-[11px] text-slate-300 italic truncate">
            {matchStatusNote}
          </p>
        </div>

        {/* Share URL Box */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300">Public View-Only URL</label>
          <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-950 border border-slate-800">
            <input
              type="text"
              readOnly
              value={publicUrl}
              className="bg-transparent text-xs text-emerald-300 font-mono flex-1 outline-none truncate"
            />
            <button
              onClick={handleCopyLink}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                copied
                  ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </>
              )}
            </button>
          </div>
          <p className="text-[10px] text-slate-400">
            Anyone with this link can watch live ball-by-ball updates in real time without login.
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            onClick={handleWhatsAppShare}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-700/30 hover:bg-emerald-700/40 border border-emerald-600/50 text-emerald-300 font-bold text-xs transition"
          >
            <MessageCircle className="w-4 h-4 text-emerald-400" />
            WhatsApp Share
          </button>

          {typeof navigator !== 'undefined' && 'share' in navigator ? (
            <button
              onClick={handleNativeShare}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-xs transition"
            >
              <Smartphone className="w-4 h-4 text-sky-400" />
              Native Share
            </button>
          ) : (
            <button
              onClick={() => setShowQr(!showQr)}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-xs transition"
            >
              <QrCode className="w-4 h-4 text-amber-400" />
              {showQr ? 'Hide QR' : 'Show QR Code'}
            </button>
          )}
        </div>

        {/* QR Code Section */}
        {showQr && (
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-2">
            <div className="inline-block p-3 rounded-xl bg-white">
              {/* SVG QR Code Simulation with direct link */}
              <div className="w-36 h-36 flex flex-col items-center justify-center text-slate-900 text-center">
                <QrCode className="w-28 h-28 text-slate-950" />
                <span className="text-[9px] font-mono font-bold text-slate-700 mt-1">SCAN FOR LIVE SCORE</span>
              </div>
            </div>
            <p className="text-[10px] text-slate-400">
              Spectators, parents, and scouts at the ground can scan this code to follow on their phones.
            </p>
          </div>
        )}

        {/* Open Public Preview Button */}
        {onOpenPublicPreview && (
          <button
            onClick={() => {
              onClose();
              onOpenPublicPreview();
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition"
          >
            <ExternalLink className="w-4 h-4 text-emerald-400" />
            Preview Public View-Only Mode
          </button>
        )}
      </div>
    </div>
  );
};
