import React, { useMemo, useState } from 'react';
import {
  X,
  Share2,
  Copy,
  Check,
  MessageCircle,
  Download,
  Smartphone,
  ExternalLink,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { MyReferralStats, referralService } from '../services/referralService';
import { authService } from '../services/authService';
import { useEffect } from 'react';
import { ReferralRewardTargetsCard } from './broadcast/ReferralRewardTargetsCard';

const PUBLIC_FALLBACK_APP_URL =
  'https://ais-pre-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app';

export function getShareableAppUrl(): string {
  if (typeof window === 'undefined') return PUBLIC_FALLBACK_APP_URL;
  const { origin, hostname } = window.location;
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.startsWith('192.168.') ||
    hostname.endsWith('.local')
  ) {
    return PUBLIC_FALLBACK_APP_URL;
  }
  return origin;
}

export function buildAppShareMessage(url: string, lang: 'ur' | 'en'): string {
  if (lang === 'ur') {
    return [
      'CricSphere — لائیو کرکٹ اسکورنگ اور بورڈ ایپ انسٹال کریں!',
      'لائیو میچز، اسکور کارڈ، ٹورنامنٹس اور کلب ریکارڈ اب ایک ہی ایپ میں۔',
      '',
      `ایپ کھولنے / انسٹال کرنے کا لنک:\n${url}`,
      '',
      'فون میں انسٹال کرنے کا آسان طریقہ:',
      '• Android (Chrome): لنک کھولیں اور Install App دبائیں (یا ⋮ → Add to Home screen)',
      '• iPhone (Safari): لنک کھولیں اور Share → Add to Home Screen دبائیں',
    ].join('\n');
  }

  return [
    'Install CricSphere — Live Cricket Scoring & Board App!',
    'Score matches ball-by-ball, share live scorecards, and manage clubs & leagues in one app.',
    '',
    `Open / Install App Link:\n${url}`,
    '',
    'How to install on your phone (No Play Store needed):',
    '• Android (Chrome): Open the link and tap Install App (or ⋮ → Add to Home screen)',
    '• iPhone (Safari): Open the link and tap Share → Add to Home Screen',
  ].join('\n');
}

interface ShareAppModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShareAppModal: React.FC<ShareAppModalProps> = ({ isOpen, onClose }) => {
  const [lang, setLang] = useState<'ur' | 'en'>('ur');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [myStats, setMyStats] = useState<MyReferralStats | null>(null);
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();

  useEffect(() => {
    if (!isOpen) return;
    const user = authService.getUser();
    if (!user) {
      setMyStats(null);
      return;
    }
    referralService.fetchMyReferralStats().then((stats) => {
      if (stats) setMyStats(stats);
    });
  }, [isOpen]);

  const baseAppUrl = useMemo(() => getShareableAppUrl(), []);
  const appUrl = useMemo(() => {
    if (!myStats?.referralCode) return baseAppUrl;
    const sep = baseAppUrl.includes('?') ? '&' : '?';
    return `${baseAppUrl}${sep}ref=${encodeURIComponent(myStats.referralCode)}`;
  }, [baseAppUrl, myStats?.referralCode]);

  const shareMessage = useMemo(() => buildAppShareMessage(appUrl, lang), [appUrl, lang]);
  const whatsappHref = useMemo(() => {
    const waUrl = myStats?.referralCode
      ? `${appUrl}&ch=whatsapp`
      : appUrl;
    const waMsg = buildAppShareMessage(waUrl, lang);
    return `https://wa.me/?text=${encodeURIComponent(waMsg)}`;
  }, [appUrl, lang, myStats?.referralCode]);

  if (!isOpen) return null;

  const logShare = (channel: 'whatsapp' | 'copy_link' | 'copy_message' | 'native_share') => {
    if (!authService.getUser()) return;
    referralService.trackShare(channel).then(() => {
      referralService.fetchMyReferralStats().then((stats) => {
        if (stats) setMyStats(stats);
      });
    });
  };

  const copyText = async (text: string, onSuccess: () => void) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const input = document.createElement('textarea');
        input.value = text;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      onSuccess();
    } catch {
      // Clipboard blocked silently
    }
  };

  const handleCopyLink = () => {
    logShare('copy_link');
    copyText(appUrl, () => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    });
  };

  const handleCopyMessage = () => {
    logShare('copy_message');
    copyText(shareMessage, () => {
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2400);
    });
  };

  const handleNativeShare = async () => {
    logShare('native_share');
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'CricSphere — Cricket App',
          text: shareMessage,
          url: appUrl,
        });
        return;
      } catch {
        // User cancelled or unsupported; fallback to copying link
      }
    }
    handleCopyMessage();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        data-theme-lock="dark"
        className="w-full max-w-md rounded-3xl bg-slate-900 border border-emerald-500/35 shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200 text-white"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-teal-950/80 to-slate-900 px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center text-emerald-300 shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-white truncate">
                Share App on WhatsApp
              </h3>
              <p className="text-xs text-emerald-300 truncate">
                دوستوں کو ایپ کا انسٹال لنک بھیجیں
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="min-w-[38px] min-h-[38px] rounded-xl text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-center transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Language Switcher */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Message Language
            </span>
            <div className="inline-flex items-center rounded-xl bg-slate-950/80 border border-white/10 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setLang('ur')}
                className={`px-3 py-1 rounded-lg transition ${
                  lang === 'ur'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                اردو
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1 rounded-lg transition ${
                  lang === 'en'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Personal Invite Stats (Signed-in Users Only) */}
          {myStats && (
            <div className="rounded-2xl bg-slate-950/90 border border-emerald-500/25 p-3 grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Shares</div>
                <div className="text-base font-black text-white font-mono">{myStats.sharesCount}</div>
              </div>
              <div className="border-x border-slate-800">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Clicks</div>
                <div className="text-base font-black text-cyan-300 font-mono">{myStats.clicksCount}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Joined</div>
                <div className="text-base font-black text-emerald-300 font-mono">{myStats.joinedCount}</div>
              </div>
            </div>
          )}

          {/* Direct App Link Field */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300 block">
              App Install Link
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={appUrl}
                onFocus={(e) => e.target.select()}
                className="flex-1 min-w-0 px-3 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-xs font-mono text-emerald-200 focus:outline-none focus:border-emerald-400"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition shrink-0 ${
                  copiedLink
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-700 text-white border border-white/15'
                }`}
              >
                {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedLink ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* WhatsApp Message Preview */}
          <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-emerald-300">
                WhatsApp Message Preview
              </span>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="text-[11px] font-semibold text-slate-300 hover:text-white flex items-center gap-1 transition"
              >
                {copiedMsg ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>
            </div>
            <pre
              dir={lang === 'ur' ? 'rtl' : 'ltr'}
              className={`text-xs text-slate-100 whitespace-pre-wrap break-words font-sans leading-relaxed ${
                lang === 'ur' ? 'text-right' : 'text-left'
              }`}
            >
              {shareMessage}
            </pre>
          </div>

          {/* Primary WhatsApp Share CTA */}
          <a
            href={whatsappHref}
            onClick={() => logShare('whatsapp')}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[46px] px-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50 transition"
          >
            <MessageCircle className="w-5 h-5" />
            <span>{lang === 'ur' ? 'WhatsApp پر شیئر کریں' : 'Share on WhatsApp'}</span>
          </a>

          {/* Secondary Actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleNativeShare}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Share2 className="w-4 h-4 text-emerald-300" />
              <span>More Apps</span>
            </button>

            <a
              href={appUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <ExternalLink className="w-4 h-4 text-cyan-300" />
              <span>Open Link</span>
            </a>
          </div>

          {/* Live Referral Reward Targets & Glowing Box */}
          <ReferralRewardTargetsCard user={authService.getUser()} compact />

          {/* Direct Install Hint for Current Device */}
          {!isInstalled && (
            <div className="rounded-2xl bg-emerald-950/45 border border-emerald-500/25 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-200">
                  <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>No Play Store Needed · Direct Install</span>
                </div>
                {isInstallable && (
                  <button
                    type="button"
                    onClick={() => {
                      promptInstall();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black flex items-center gap-1 transition shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Install</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-200 leading-relaxed">
                {isIOS
                  ? 'On iPhone/iPad (Safari): tap Share → Add to Home Screen.'
                  : 'Friends open the link in Chrome and tap Install App (or ⋮ → Add to Home screen). On iPhone Safari: Share → Add to Home Screen.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
