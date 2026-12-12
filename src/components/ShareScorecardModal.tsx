import React, { useEffect, useMemo, useState } from 'react';
import { CricketMatch } from '../types';
import {
  buildScorecardShareUrl,
  buildScorecardTextSummary,
  copyTextToClipboard,
} from '../utils/scorecardShare';
import {
  generateScorecardImageBlob,
  generateScorecardPdfBlob,
  shareScorecardFile,
  triggerBlobDownload,
} from '../utils/scorecardExport';
import {
  Share2,
  X,
  Link2,
  CheckCircle2,
  MessageCircle,
  FileText,
  Image as ImageIcon,
  Download,
  FileDown,
  Loader2,
} from 'lucide-react';

interface ShareScorecardModalProps {
  match: CricketMatch;
  isOpen: boolean;
  onClose: () => void;
}

export const ShareScorecardModal: React.FC<ShareScorecardModalProps> = ({
  match,
  isOpen,
  onClose,
}) => {
  const [copiedMode, setCopiedMode] = useState<'link' | 'text' | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [cachedImage, setCachedImage] = useState<{ blob: Blob; dataUrl: string; filename: string } | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [activeBusyAction, setActiveBusyAction] = useState<
    'pdf_download' | 'pdf_share' | 'img_download' | 'img_share' | null
  >(null);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') {
      return `/?view=public_scoreboard&matchId=${encodeURIComponent(match.id)}&public=true`;
    }
    return buildScorecardShareUrl(window.location.origin, window.location.pathname, match.id);
  }, [match.id]);

  const summaryText = useMemo(
    () => buildScorecardTextSummary(match, shareUrl),
    [match, shareUrl]
  );

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setIsGeneratingPreview(true);
    setShareNote(null);

    generateScorecardImageBlob(match)
      .then((res) => {
        if (!cancelled) {
          setCachedImage(res);
          setPreviewDataUrl(res.dataUrl);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewDataUrl(null);
        }
      })
      .finally(() => {
        if (!cancelled) setIsGeneratingPreview(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, match]);

  if (!isOpen) return null;

  const teamAName = match.teamA?.teamName || (match.teamA as any)?.name || 'Team A';
  const teamBName = match.teamB?.teamName || (match.teamB as any)?.name || 'Team B';
  const shareTitle = match.matchTitle || `${teamAName} vs ${teamBName} — Match Scorecard`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(summaryText)}`;

  const handlePdfAction = async (mode: 'download' | 'share') => {
    setActiveBusyAction(mode === 'download' ? 'pdf_download' : 'pdf_share');
    setShareNote(null);
    try {
      const { blob, filename } = await generateScorecardPdfBlob(match);
      if (mode === 'download') {
        triggerBlobDownload(blob, filename);
        setShareNote('Full match scorecard PDF downloaded.');
      } else {
        const outcome = await shareScorecardFile(
          blob,
          filename,
          'application/pdf',
          shareTitle,
          summaryText
        );
        setShareNote(
          outcome === 'shared'
            ? 'PDF scorecard ready to share.'
            : 'PDF downloaded — ready to attach on WhatsApp or email.'
        );
      }
    } catch {
      setShareNote('Could not generate PDF scorecard. Please retry.');
    } finally {
      setActiveBusyAction(null);
    }
  };

  const handleImageAction = async (mode: 'download' | 'share') => {
    setActiveBusyAction(mode === 'download' ? 'img_download' : 'img_share');
    setShareNote(null);
    try {
      const imgResult = cachedImage || (await generateScorecardImageBlob(match));
      if (mode === 'download') {
        triggerBlobDownload(imgResult.blob, imgResult.filename);
        setShareNote('Full match scorecard image (PNG) downloaded.');
      } else {
        const outcome = await shareScorecardFile(
          imgResult.blob,
          imgResult.filename,
          'image/png',
          shareTitle,
          summaryText
        );
        setShareNote(
          outcome === 'shared'
            ? 'Image scorecard ready to share.'
            : 'Image (PNG) downloaded — ready to send on WhatsApp or social.'
        );
      }
    } catch {
      setShareNote('Could not generate scorecard image. Please retry.');
    } finally {
      setActiveBusyAction(null);
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopiedMode('link');
      setShareNote('Public scorecard link copied.');
      setTimeout(() => setCopiedMode(null), 2500);
    } else {
      setShareNote('Select and copy the link manually below.');
    }
  };

  const handleCopySummary = async () => {
    const ok = await copyTextToClipboard(summaryText);
    if (ok) {
      setCopiedMode('text');
      setShareNote('Formatted match summary copied.');
      setTimeout(() => setCopiedMode(null), 2500);
    } else {
      setShareNote('Unable to access clipboard automatically.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share Match Scorecard"
    >
      <div className="w-full sm:max-w-2xl bg-slate-900 border border-slate-700/80 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden text-white max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Share2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-white truncate">
                Export &amp; Share Full Match Scorecard
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                Share PDF report, PNG image, or public scorecard link
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition shrink-0"
            aria-label="Close share dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Primary File Exports: PDF & Image */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* PDF Card */}
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileDown className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="text-xs font-black text-white">PDF Scorecard</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">Complete Match</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={activeBusyAction !== null}
                  onClick={() => handlePdfAction('download')}
                  className="min-h-[42px] px-3 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition"
                >
                  {activeBusyAction === 'pdf_download' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>Save PDF</span>
                </button>
                <button
                  type="button"
                  disabled={activeBusyAction !== null}
                  onClick={() => handlePdfAction('share')}
                  className="min-h-[42px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition"
                >
                  {activeBusyAction === 'pdf_share' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5 text-rose-300" />
                  )}
                  <span>Share PDF</span>
                </button>
              </div>
            </div>

            {/* PNG Image Card */}
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-black text-white">Image Scorecard (PNG)</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">HD Poster</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={activeBusyAction !== null}
                  onClick={() => handleImageAction('download')}
                  className="min-h-[42px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap transition"
                >
                  {activeBusyAction === 'img_download' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>Save Image</span>
                </button>
                <button
                  type="button"
                  disabled={activeBusyAction !== null}
                  onClick={() => handleImageAction('share')}
                  className="min-h-[42px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition"
                >
                  {activeBusyAction === 'img_share' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  <span>Share Image</span>
                </button>
              </div>
            </div>
          </div>

          {shareNote && (
            <p className="text-xs font-semibold text-emerald-400 text-center bg-emerald-950/30 border border-emerald-500/30 rounded-xl py-2 px-3">
              {shareNote}
            </p>
          )}

          {/* Live Image Preview */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="font-bold uppercase tracking-wider">Full Match Graphic Preview</span>
              <span className="font-mono">Single-Page Complete Scorecard</span>
            </div>
            <div className="rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden max-h-64 overflow-y-auto">
              {isGeneratingPreview ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                  <Loader2 className="w-5 h-5 text-emerald-400 animate-spin" />
                  <span>Rendering full match scorecard...</span>
                </div>
              ) : previewDataUrl ? (
                <img
                  src={previewDataUrl}
                  alt={shareTitle}
                  className="w-full h-auto block"
                />
              ) : (
                <div className="py-8 text-center text-xs text-slate-500">
                  Preview unavailable — click Save PDF or Save Image above to export.
                </div>
              )}
            </div>
          </div>

          {/* Direct Public URL */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Live Scorecard Link
            </label>
            <div className="flex items-stretch gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.target.select()}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 focus:outline-none focus:border-emerald-500/60"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[42px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition shrink-0"
              >
                {copiedMode === 'link' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-4 h-4 text-sky-400" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* WhatsApp & Copy Text Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap transition"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send Summary on WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleCopySummary}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap transition"
            >
              {copiedMode === 'text' ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-300">Summary Copied</span>
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 text-sky-400" />
                  <span>Copy Text Summary</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
