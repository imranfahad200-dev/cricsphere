import React, { useEffect, useState } from 'react';
import { CricketBoard, UserAccount } from '../types';
import { boardService } from '../services/boardService';
import { isAppAdmin } from '../utils/rbac';
import {
  X,
  Share2,
  Copy,
  Check,
  Shield,
  Lock,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';

interface ShareBoardModalProps {
  isOpen: boolean;
  onClose: () => void;
  board: CricketBoard;
  user: UserAccount | null;
}

export function buildSharedBoardUrl(boardId: string, originOverride?: string): string {
  const params = new URLSearchParams();
  params.set('view', 'board_dashboard');
  params.set('boardId', boardId);
  params.set('shareBoard', 'true');
  if (originOverride) {
    return `${originOverride.replace(/\/+$/, '')}/?${params.toString()}`;
  }
  if (typeof window === 'undefined') {
    return `/?${params.toString()}`;
  }
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  return `${baseUrl}?${params.toString()}`;
}

export const ShareBoardModal: React.FC<ShareBoardModalProps> = ({
  isOpen,
  onClose,
  board,
  user,
}) => {
  const [copied, setCopied] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const shareUrl = buildSharedBoardUrl(board.id);

  useEffect(() => {
    if (!isOpen) return;
    setCopied(false);
    if (isAppAdmin(user)) {
      setSyncing(true);
      boardService
        .pushBoardsAndTeamsToServer()
        .catch(() => false)
        .finally(() => setSyncing(false));
    }
  }, [isOpen, board.id, user?.id]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement('input');
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${board.name} — Official Cricket Board`,
          text: `View ${board.name} clubs, matches, points table & players:`,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or unsupported; fallback to copy
      }
    }
    await handleCopy();
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `${board.name} (${board.city}, ${board.country}) — Official Cricket Board:\n${shareUrl}`
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-slate-900 border border-emerald-500/30 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Share2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-black text-white truncate">
                Share Cricket Board
              </h3>
              <p className="text-xs text-emerald-400 truncate">{board.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Board Preview Chip */}
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-950/80 border border-slate-800">
            <img
              src={
                board.logo ||
                'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200&auto=format&fit=crop&q=80'
              }
              alt={board.name}
              className="w-12 h-12 rounded-xl object-cover border border-emerald-500/30 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-mono font-bold text-emerald-400">
                {board.registrationNumber}
              </div>
              <div className="text-sm font-black text-white truncate">{board.name}</div>
              <div className="text-[11px] text-slate-400 truncate">
                {board.city}, {board.region} • {board.country}
              </div>
            </div>
            <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>

          {/* Privacy & Single-Board Lock Guarantee */}
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-black text-emerald-300">
              <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Single-Board Public View · حساس ڈیٹا مکمل محفوظ</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed" dir="rtl">
              اس لنک کو کھولنے والے یوزر کے پاس صرف یہی بورڈ اوپن ہوگا۔ کلبز، میچز، پوائنٹس ٹیبل، عہدیداران اور کھلاڑیوں کا کرکٹ ڈیٹا نظر آئے گا، لیکن کھلاڑیوں کے شناختی کارڈز، موبائل نمبرز اور ذاتی رابطہ کی تفصیلات مکمل طور پر پوشیدہ رہیں گی۔
            </p>
          </div>

          {/* Share URL Field */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Direct Single-Board Link
              </label>
              {syncing && (
                <span className="text-[10px] text-emerald-400 font-semibold">
                  Syncing board...
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.target.select()}
                className="flex-1 px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={handleCopy}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shrink-0 ${
                  copied
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-750 text-white border border-slate-700'
                }`}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Quick Share Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={handleNativeShare}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow"
            >
              <Share2 className="w-4 h-4" />
              <span>Share Link</span>
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 border border-emerald-500/30 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>

            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Preview View</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
