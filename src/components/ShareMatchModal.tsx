import React, { useEffect, useState } from 'react';
import { LiveMatch, CricketMatch } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { authService } from '../services/authService';
import {
  Share2,
  Copy,
  Check,
  ExternalLink,
  QrCode,
  Smartphone,
  MessageCircle,
  X,
  Users,
  RefreshCw,
  ShieldOff,
  Radio,
  Eye,
  AlertCircle,
} from 'lucide-react';

interface ShareMatchModalProps {
  match: LiveMatch | CricketMatch | any;
  isOpen?: boolean;
  initialTab?: 'co_scorer' | 'public';
  isBoardOfficial?: boolean;
  onClose: () => void;
  onOpenPublicPreview?: () => void;
  onMatchUpdated?: (updated: CricketMatch) => void;
}

export const ShareMatchModal: React.FC<ShareMatchModalProps> = ({
  match,
  isOpen = true,
  initialTab,
  isBoardOfficial = false,
  onClose,
  onOpenPublicPreview,
  onMatchUpdated,
}) => {
  const isCricketMatch = Boolean(match && ('matchTitle' in match || 'innings1' in match));

  const [shareTab, setShareTab] = useState<'co_scorer' | 'public'>(() =>
    initialTab || (isCricketMatch ? 'co_scorer' : 'public')
  );
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  // Second Scorer Link State
  const [scorerToken, setScorerToken] = useState<string>(
    () => match?.coScorerAccess?.token || (match?.id ? cricketEngine.getMatchScorerToken(match.id) || '' : '')
  );
  const [loadingScorerLink, setLoadingScorerLink] = useState(false);
  const [revokingScorerLink, setRevokingScorerLink] = useState(false);
  const [scorerError, setScorerError] = useState<string | null>(null);
  const [scorerNotice, setScorerNotice] = useState<string | null>(null);

  const currentUser = authService.getUser();
  const isAdminUser = Boolean(
    currentUser &&
      (currentUser.isAppAdmin === true ||
        currentUser.role === 'admin' ||
        currentUser.role === 'super_admin')
  );
  const isCompletedMatch = Boolean(
    match &&
      (String(match.status || '').toLowerCase() === 'completed' ||
        String(match.status || '').toLowerCase() === 'finished')
  );
  const isOwnerOrAdmin = Boolean(
    currentUser &&
      match &&
      (isAdminUser ||
        (!isCompletedMatch &&
          (isBoardOfficial ||
            currentUser.id === match.ownerId ||
            currentUser.id === match.createdBy ||
            (currentUser.localMobile && match.ownerMobile === currentUser.localMobile) ||
            (!match.ownerId && !match.createdBy && !match.ownerMobile))))
  );

  useEffect(() => {
    if (!isOpen || !match?.id) return;
    setCopied(false);
    setScorerError(null);

    const existingToken =
      match?.coScorerAccess?.token || cricketEngine.getMatchScorerToken(match.id) || '';
    if (existingToken) {
      setScorerToken(existingToken);
      return;
    }

    if (isCricketMatch && shareTab === 'co_scorer' && isOwnerOrAdmin) {
      setLoadingScorerLink(true);
      cricketEngine
        .generateSecondScorerLink(match.id, false)
        .then((res) => {
          setScorerToken(res.scorerToken);
          const fresh = cricketEngine.getMatch(match.id);
          if (fresh) onMatchUpdated?.(fresh);
        })
        .catch((err: any) => {
          setScorerError(err?.message || 'Unable to generate Second Scorer link.');
        })
        .finally(() => setLoadingScorerLink(false));
    }
  }, [isOpen, match?.id, shareTab, isCricketMatch, isOwnerOrAdmin]);

  if (!isOpen || !match) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const publicUrl = `${origin}/?view=live_match&matchId=${encodeURIComponent(match.id)}&public=true`;
  const secondScorerUrl = scorerToken
    ? `${origin}/?view=live_match&matchId=${encodeURIComponent(match.id)}&scorerToken=${encodeURIComponent(scorerToken)}`
    : '';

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
  let lastBallSummary = '';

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
      const lastBall = currentInnings.balls?.[currentInnings.balls.length - 1];
      if (lastBall) {
        lastBallSummary = `Over ${lastBall.overNumber}.${lastBall.ballNumberInOver}: ${lastBall.commentary || `${lastBall.totalBallRuns} runs`}`;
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

  const activeUrl = shareTab === 'co_scorer' ? secondScorerUrl : publicUrl;

  const shareTitle =
    shareTab === 'co_scorer'
      ? `📲 SECOND SCORER INVITE: ${teamAShort} vs ${teamBShort}`
      : `🏏 LIVE MATCH: ${teamAShort} vs ${teamBShort} - ${matchTitle}`;

  const shareText =
    shareTab === 'co_scorer'
      ? `📲 SECOND SCORER INVITE: ${matchTitle}\n📍 ${matchVenue}\n🏏 Current Score: ${battingShort} ${battingScore}/${battingWkts} (${battingOvs} ov)\n${lastBallSummary ? `⚡ Last Input: ${lastBallSummary}\n` : ''}\nOpen this link on your mobile device to resume live scoring seamlessly from the first scorer's last input:\n${secondScorerUrl}`
      : `🏏 LIVE SCOREBOARD: ${matchTitle}\n📍 ${matchVenue}\n\n${battingShort} ${battingScore}/${battingWkts} (${battingOvs} ov)\nTarget: ${targetRuns ? targetRuns : '1st Innings'}\n⚡ ${matchStatusNote}\n\n👉 Watch live real-time score updates here:\n${publicUrl}`;

  const handleGenerateOrRotate = async (regenerate = false) => {
    if (!match?.id) return;
    setScorerError(null);
    setScorerNotice(null);
    setLoadingScorerLink(true);
    try {
      const res = await cricketEngine.generateSecondScorerLink(match.id, regenerate);
      setScorerToken(res.scorerToken);
      setScorerNotice(
        regenerate
          ? 'New Second Scorer link created. Previous link deactivated.'
          : 'Second Scorer link ready.'
      );
      const fresh = cricketEngine.getMatch(match.id);
      if (fresh) onMatchUpdated?.(fresh);
    } catch (err: any) {
      setScorerError(err?.message || 'Could not create Second Scorer link.');
    } finally {
      setLoadingScorerLink(false);
    }
  };

  const handleRevokeLink = async () => {
    if (!match?.id) return;
    setScorerError(null);
    setScorerNotice(null);
    setRevokingScorerLink(true);
    try {
      await cricketEngine.revokeSecondScorerLink(match.id);
      setScorerToken('');
      setScorerNotice('Second Scorer link revoked. Co-scoring access disabled.');
      const fresh = cricketEngine.getMatch(match.id);
      if (fresh) onMatchUpdated?.(fresh);
    } catch (err: any) {
      setScorerError(err?.message || 'Could not revoke Second Scorer link.');
    } finally {
      setRevokingScorerLink(false);
    }
  };

  const handleCopyLink = async () => {
    if (!activeUrl) return;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(activeUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch (err) {
      console.error('Failed to copy', err);
    }
  };

  const handleNativeShare = async () => {
    if (!activeUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: activeUrl,
        });
      } catch {
        // User canceled
      }
    } else {
      handleCopyLink();
    }
  };

  const handleWhatsAppShare = () => {
    if (!activeUrl) return;
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const joinedScorers = Array.isArray(match?.coScorerAccess?.joinedScorers)
    ? match.coScorerAccess.joinedScorers
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-md overflow-y-auto animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-emerald-500/30 rounded-3xl p-5 shadow-2xl relative space-y-4 my-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Share Match & Second Scorer</h3>
              <p className="text-xs text-slate-400">
                Share live co-scoring handoff or public scoreboard link
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switch Tabs */}
        {isCricketMatch && (
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-950 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setShareTab('co_scorer');
                setCopied(false);
              }}
              className={`py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                shareTab === 'co_scorer'
                  ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Second Scorer Link</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShareTab('public');
                setCopied(false);
              }}
              className={`py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                shareTab === 'public'
                  ? 'bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/20'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Public View-Only</span>
            </button>
          </div>
        )}

        {/* Live Match Sync Snapshot Card */}
        <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <Radio className="w-3 h-3 text-rose-500 animate-pulse" />
              {shareTab === 'co_scorer' ? 'Live Co-Scorer Handoff Ready' : 'Live Broadcast Link'}
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              {shareTab === 'co_scorer' ? 'Scoring Mode' : 'View-Only'}
            </span>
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
            {shareTab === 'co_scorer' && lastBallSummary ? `Last Input: ${lastBallSummary}` : matchStatusNote}
          </p>
        </div>

        {/* Notices / Errors */}
        {scorerError && shareTab === 'co_scorer' && (
          <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{scorerError}</span>
          </div>
        )}
        {scorerNotice && shareTab === 'co_scorer' && (
          <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{scorerNotice}</span>
          </div>
        )}

        {/* Link Box */}
        {shareTab === 'co_scorer' ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-emerald-300">
                Second Scorer Link
              </label>
              {isOwnerOrAdmin && scorerToken && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={loadingScorerLink}
                    onClick={() => handleGenerateOrRotate(true)}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-sky-300 flex items-center gap-1 transition"
                    title="Create fresh Second Scorer link and invalidate old link"
                  >
                    <RefreshCw className={`w-3 h-3 ${loadingScorerLink ? 'animate-spin' : ''}`} />
                    Reset
                  </button>
                  <button
                    type="button"
                    disabled={revokingScorerLink}
                    onClick={handleRevokeLink}
                    className="px-2 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/30 text-[10px] font-bold text-rose-300 flex items-center gap-1 transition"
                    title="Disable Second Scorer access"
                  >
                    <ShieldOff className="w-3 h-3" />
                    Revoke
                  </button>
                </div>
              )}
            </div>

            {loadingScorerLink ? (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 flex items-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                <span>Generating secure Second Scorer link...</span>
              </div>
            ) : secondScorerUrl ? (
              <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-950 border border-emerald-500/40">
                <input
                  type="text"
                  readOnly
                  value={secondScorerUrl}
                  aria-label="Second Scorer URL"
                  className="bg-transparent text-xs text-emerald-300 font-mono flex-1 outline-none truncate"
                />
                <button
                  type="button"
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
            ) : (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">
                  {isOwnerOrAdmin
                    ? 'Second Scorer link is currently disabled.'
                    : 'Only the match creator can generate or reset this link.'}
                </span>
                {isOwnerOrAdmin && (
                  <button
                    type="button"
                    onClick={() => handleGenerateOrRotate(false)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition flex-shrink-0"
                  >
                    Create Link
                  </button>
                )}
              </div>
            )}

            <p className="text-[11px] text-slate-300 leading-relaxed">
              Opening this link on a second mobile device launches live scoring directly from the first scorer's last ball, striker, and bowler with real-time sync.
            </p>

            {joinedScorers.length > 0 && (
              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Linked Scorers ({joinedScorers.length})
                </div>
                <div className="space-y-1 max-h-24 overflow-y-auto">
                  {joinedScorers.map((s: any) => (
                    <div key={s.id} className="flex items-center justify-between text-[11px] text-slate-200">
                      <span className="truncate font-semibold">{s.name || 'Second Scorer'}</span>
                      <span className="text-[10px] text-emerald-400 font-mono flex-shrink-0">
                        {s.mobile || 'Synced'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Public View-Only URL</label>
            <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-950 border border-slate-800">
              <input
                type="text"
                readOnly
                value={publicUrl}
                aria-label="Public View-Only URL"
                className="bg-transparent text-xs text-sky-300 font-mono flex-1 outline-none truncate"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                  copied
                    ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                    : 'bg-sky-600 hover:bg-sky-500 text-white'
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
              Anyone with this link can watch live ball-by-ball updates in view-only scoreboard mode.
            </p>
          </div>
        )}

        {/* Quick Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            disabled={!activeUrl}
            onClick={handleWhatsAppShare}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-700/30 hover:bg-emerald-700/40 disabled:opacity-40 border border-emerald-600/50 text-emerald-300 font-bold text-xs transition"
          >
            <MessageCircle className="w-4 h-4 text-emerald-400" />
            WhatsApp Share
          </button>

          {typeof navigator !== 'undefined' && 'share' in navigator ? (
            <button
              type="button"
              disabled={!activeUrl}
              onClick={handleNativeShare}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-white font-bold text-xs transition"
            >
              <Smartphone className="w-4 h-4 text-sky-400" />
              Native Share
            </button>
          ) : (
            <button
              type="button"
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
              <div className="w-36 h-36 flex flex-col items-center justify-center text-slate-900 text-center">
                <QrCode className="w-28 h-28 text-slate-950" />
                <span className="text-[9px] font-mono font-bold text-slate-700 mt-1">
                  {shareTab === 'co_scorer' ? 'SCAN FOR CO-SCORING' : 'SCAN FOR LIVE SCORE'}
                </span>
              </div>
            </div>
            <p className="text-[10px] text-slate-400">
              {shareTab === 'co_scorer'
                ? 'Second scorer can scan or open the copied link to resume from last input.'
                : 'Spectators at the ground can follow live updates on their phones.'}
            </p>
          </div>
        )}

        {/* Open Public Preview Button */}
        {onOpenPublicPreview && shareTab === 'public' && (
          <button
            type="button"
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
