import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  X,
  RotateCcw,
  WifiOff,
  AlertCircle,
  BookOpen,
  MessageCircleQuestion,
  Minimize2,
  Presentation,
  ChevronLeft,
} from 'lucide-react';
import { UserAccount } from '../../types';
import {
  PRESENTATION_DECK,
  PresentationScope,
  PresentationSlide,
  detectPreferUrdu,
  matchPresentationsByQuery,
} from '../../data/featurePresentationData';
import { ChatPresentationCard } from './ChatPresentationCard';
import { PresentationIcon } from '../boards/BoardPresentationView';

export type ChatLanguageMode = 'auto' | 'ur' | 'en';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isOfflineGuide?: boolean;
  slides?: PresentationSlide[];
  slideLang?: 'ur' | 'en';
  timestamp: number;
}

interface AppHelpChatbotProps {
  activeView: string;
  user: UserAccount | null;
  isOnline?: boolean;
  isImmersiveScoringMode?: boolean;
}

interface StarterQuestion {
  id: string;
  label: string;
  prompt: string;
  dir: 'rtl' | 'ltr';
}

const STARTER_QUESTIONS: StarterQuestion[] = [
  {
    id: 'board-boundary',
    label: 'بورڈ باؤنڈری کیسے سیو کریں؟',
    prompt: 'بورڈ کی گوگل میپ پر باؤنڈری کیسے لگائیں اور سیو کریں؟',
    dir: 'rtl',
  },
  {
    id: 'club-ranges',
    label: 'کلب کی حدود (رینج) کیسے سیٹ کریں؟',
    prompt: 'بورڈ کے اندر ہر کلب کی حدود اور رینج کیسے سیٹ کریں؟',
    dir: 'rtl',
  },
  {
    id: 'share-scorer',
    label: 'کسی سے سکورنگ کروانے کا لنک کیسے شئیر کریں؟',
    prompt: 'میچ کی سکورنگ کے لیے لنک کسی کے ساتھ کیسے شئیر کریں؟',
    dir: 'rtl',
  },
  {
    id: 'live-match',
    label: 'لائیو میچ اور سکورنگ کیسے شروع کریں؟',
    prompt: 'لائیو میچ اور بال بائی بال سکورنگ کیسے شروع کریں؟',
    dir: 'rtl',
  },
  {
    id: 'scorecard-share',
    label: 'Scorecard PDF / Image Share Guide',
    prompt: 'How do I download or share a Scorecard as PDF or PNG image?',
    dir: 'ltr',
  },
];

function getBuiltInOfflineGuide(query: string, lang: ChatLanguageMode): string {
  const q = query.toLowerCase();
  const preferUrdu =
    lang === 'ur' ||
    (lang === 'auto' &&
      (/[\u0600-\u06FF]/.test(query) ||
        /\b(kaise|kesy|kese|kya|kyun|kab|kahan|karein|karen|batao|bataen|shuru|scorecard|offline|urdu|madad)\b/i.test(
          q
        )));

  const isScorecard =
    /scorecard|pdf|image|png|share|سکور کارڈ|پی ڈی ایف|تصویر|شیئر/.test(q);
  const isMatch = /match|score|scoring|live|ball|میچ|سکور|لائیو|بال/.test(q);
  const isTournament = /tournament|league|points|nrr|board|official|ٹورنامنٹ|لیگ|بورڈ|آفیشل/.test(q);
  const isOffline = /offline|sync|upload|install|pwa|آف لائن|اپلوڈ|انسٹال/.test(q);

  if (preferUrdu) {
    if (isScorecard) {
      return `آف لائن یوزر گائیڈ (انٹرنیٹ بند ہے):\n1. Matches ٹیب میں جا کر اپنا میچ کھولیں اور Scorecard ویو منتخب کریں۔\n2. ایک ہی اسکرین پر دونوں اننگز، بیٹنگ، بولنگ، ایکسٹراز اور فال آف وکٹس نظر آئیں گے۔\n3. اوپر دیے گئے Share / Export بٹن سے PDF ڈاؤن لوڈ کریں یا Scorecard Image (PNG) شیئر کریں۔`;
    }
    if (isMatch) {
      return `آف لائن یوزر گائیڈ (انٹرنیٹ بند ہے):\n1. Matches ٹیب میں "New Match" پر کلک کریں۔\n2. ٹیمیں، اوورز، ٹاس اور اوپننگ کھلاڑی منتخب کر کے "Start Match" دبائیں۔\n3. لائیو اسکرین سے رنز (0-6)، وائیڈ/نو بال، وکٹ اور Undo کنٹرول استعمال کریں — آف لائن اسکورنگ بھی محفوظ ہو کر آن لائن ہونے پر خود اپلوڈ ہو جائے گی۔`;
    }
    if (isTournament) {
      return `آف لائن یوزر گائیڈ (انٹرنیٹ بند ہے):\n• ٹورنامنٹ/لیگ کے لیے "Leagues" ٹیب کھولیں اور Formula 1/2/3 یا Round Robin کے ساتھ فکسچرز اور پوائنٹس ٹیبل دیکھیں۔\n• کرکٹ بورڈز اور آفیشلز دیکھنے کے لیے "More -> Cricket Boards" کھولیں۔`;
    }
    if (isOffline) {
      return `آف لائن یوزر گائیڈ (انٹرنیٹ بند ہے):\n• CricSphere مکمل آف لائن کام کرتا ہے۔ آپ میچ بنا سکتے ہیں، بال بائی بال سکورنگ کر سکتے ہیں اور سائن اپ بھی کر سکتے ہیں۔\n• جیسے ہی انٹرنیٹ آن ہوگا، تمام محفوظ ڈیٹا خودکار طریقے سے سرور پر اپلوڈ ہو جائے گا۔`;
    }
    return `آپ اس وقت آف لائن ہیں، اس لیے لائیو AI چیٹ عارضی طور پر بند ہے۔\nاہم رہنمائی:\n• Matches: نیا میچ اور لائیو اسکورنگ\n• Scorecard: PDF اور تصویر (PNG) شیئرنگ\n• Leagues: ٹورنامنٹس اور پوائنٹس ٹیبل\n• More: کرکٹ بورڈز، ٹریننگ اور ایڈز\n• Back بٹن: ہر اندرونی صفحے پر 3D بیک بٹن سے پچھلے صفحے پر جائیں۔\nانٹرنیٹ آن ہوتے ہی آپ اردو یا انگلش میں کوئی بھی سوال پوچھ سکتے ہیں۔`;
  }

  if (isScorecard) {
    return `Offline User Guide (No Internet):\n1. Open the Matches tab, select any match, and switch to Scorecard.\n2. View the full single-screen scorecard (batting, bowling, extras, fall of wickets, and match summary).\n3. Use Share / Export to download a PDF file or export/share a PNG Scorecard Image.`;
  }
  if (isMatch) {
    return `Offline User Guide (No Internet):\n1. Open Matches -> tap New Match.\n2. Choose format/overs, teams, toss decision, and openers -> Start Match.\n3. Score runs (0-6), extras, wickets, or Undo — offline scoring is queued safely and uploads automatically once online.`;
  }
  if (isTournament) {
    return `Offline User Guide (No Internet):\n• Open Leagues for Tournaments (Formula 1/2/3, Round Robin), fixtures, and live Points Table & NRR.\n• Open More -> Cricket Boards for affiliated boards, rosters, and officials.`;
  }
  if (isOffline) {
    return `Offline User Guide (No Internet):\n• CricSphere works completely offline for sign-ups, live scoring, matches, and boards.\n• Every change queues on your device and uploads automatically to the server as soon as you reconnect.`;
  }
  return `You are currently offline, so live AI chat is paused.\nQuick CricSphere Guide:\n• Matches: Start matches, score ball-by-ball, share PDF/PNG scorecards.\n• Leagues: Tournaments, fixtures, and live NRR standings.\n• More: Cricket Boards, Training Sessions, Plans, and Sponsor Hub.\n• Back Button: Tap the 3D Back button on any page to return.\nReconnect to ask any custom question in English or Urdu.`;
}

export const AppHelpChatbot: React.FC<AppHelpChatbotProps> = ({
  activeView,
  user,
  isOnline = true,
  isImmersiveScoringMode = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState<ChatLanguageMode>('auto');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [showSlidesBrowser, setShowSlidesBrowser] = useState(false);
  const [slidesScopeFilter, setSlidesScopeFilter] = useState<'all' | PresentationScope>('all');

  const listEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Immediately close & hide the Help Bot whenever the scoring engine opens
  useEffect(() => {
    if (isImmersiveScoringMode) {
      setIsOpen(false);
    }
  }, [isImmersiveScoringMode]);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (isImmersiveScoringMode) {
    return null;
  }

  const sendMessage = async (textOverride?: string, skipAppendUser = false) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || isLoading) return;

    setErrorMsg(null);
    setLastFailedPrompt(null);

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };

    const nextMessages = skipAppendUser ? messages : [...messages, userMsg];
    if (!skipAppendUser) {
      setMessages(nextMessages);
      setInput('');
    }

    const preferUr = detectPreferUrdu(trimmed, language);
    const matchedSlides = matchPresentationsByQuery(trimmed, {
      scope: 'all',
      limit: 1,
    });

    const currentlyOnline =
      isOnline && (typeof navigator === 'undefined' || navigator.onLine !== false);

    if (!currentlyOnline) {
      const offlineReply: ChatMessage = {
        id: `m_${Date.now()}_offline`,
        role: 'model',
        text: matchedSlides.length > 0
          ? preferUr
            ? 'آپ کی پوچھی گئی معلومات کی آسان پریزینٹیشن نیچے دی گئی ہے:'
            : 'Here is the step-by-step visual guide for that feature:'
          : getBuiltInOfflineGuide(trimmed, language),
        slides: matchedSlides.length > 0 ? matchedSlides : undefined,
        slideLang: preferUr ? 'ur' : 'en',
        isOfflineGuide: true,
        timestamp: Date.now(),
      };
      setMessages([...nextMessages, offlineReply]);
      return;
    }

    setIsLoading(true);
    try {
      const historyPayload = nextMessages
        .filter((m) => !m.isOfflineGuide)
        .slice(0, -1)
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/ai/help-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          language,
          currentView: activeView || 'home',
          userRole: user?.role || 'guest',
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.reply) {
        if (matchedSlides.length > 0) {
          const fallbackSlideMsg: ChatMessage = {
            id: `m_${Date.now()}_slide`,
            role: 'model',
            text: preferUr
              ? 'اس فیچر کی آسان پریزینٹیشن سلائیڈ نیچے دیکھیں:'
              : 'Here is the interactive guide slide for that feature:',
            slides: matchedSlides,
            slideLang: preferUr ? 'ur' : 'en',
            isOfflineGuide: true,
            timestamp: Date.now(),
          };
          setMessages((prev) => [...prev, fallbackSlideMsg]);
          return;
        }
        const msg =
          data?.error ||
          (language === 'ur'
            ? 'مددگار سروس سے جواب حاصل کرنے میں دشواری ہوئی۔ دوبارہ کوشش کریں۔'
            : 'Unable to get a response from CricSphere Help right now.');
        setErrorMsg(msg);
        setLastFailedPrompt(trimmed);
        return;
      }

      const modelMsg: ChatMessage = {
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        role: 'model',
        text: String(data.reply),
        slides: matchedSlides.length > 0 ? matchedSlides : undefined,
        slideLang: preferUr ? 'ur' : 'en',
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, modelMsg]);
    } catch {
      if (matchedSlides.length > 0) {
        const fallbackSlideMsg: ChatMessage = {
          id: `m_${Date.now()}_slide_net`,
          role: 'model',
          text: preferUr
            ? 'انٹرنیٹ سست ہونے کے باوجود اس فیچر کی آسان سلائیڈ حاضر ہے:'
            : 'Here is the built-in interactive guide slide for that feature:',
          slides: matchedSlides,
          slideLang: preferUr ? 'ur' : 'en',
          isOfflineGuide: true,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, fallbackSlideMsg]);
        return;
      }
      setErrorMsg(
        language === 'ur'
          ? 'نیٹ ورک کنکشن میں مسئلہ آیا۔ براہ کرم دوبارہ کوشش کریں۔'
          : 'Network error while reaching CricSphere Help. Please try again.'
      );
      setLastFailedPrompt(trimmed);
    } finally {
      setIsLoading(false);
    }
  };

  const openSlideInChat = (slide: PresentationSlide) => {
    const preferUr = language === 'en' ? false : true;
    const userMsg: ChatMessage = {
      id: `u_s_${Date.now()}`,
      role: 'user',
      text: preferUr ? `${slide.title.ur} کیسے استعمال کریں؟` : `How to use ${slide.title.en}?`,
      timestamp: Date.now(),
    };
    const botMsg: ChatMessage = {
      id: `m_s_${Date.now()}_${slide.id}`,
      role: 'model',
      text: preferUr ? slide.summary.ur : slide.summary.en,
      slides: [slide],
      slideLang: preferUr ? 'ur' : 'en',
      isOfflineGuide: true,
      timestamp: Date.now(),
    };
    setShowSlidesBrowser(false);
    setMessages((prev) => [...prev, userMsg, botMsg]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSlidesBrowser(false);
    void sendMessage();
  };

  const handleReset = () => {
    setMessages([]);
    setErrorMsg(null);
    setLastFailedPrompt(null);
    setShowSlidesBrowser(false);
  };

  return (
    <div
      className={`fixed z-40 left-0 top-1/2 -translate-y-1/2 flex items-center pointer-events-none ${
        isOpen ? '!z-50' : ''
      }`}
    >
      {/* High-Contrast Porcelain & Royal Indigo Edge-Docked Launcher Tab */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Minimize Help Bot' : 'Open Help Bot (Urdu & English)'}
        className={`pointer-events-auto group relative min-h-[48px] w-10 sm:w-11 py-3 px-1 rounded-l-none rounded-r-2xl border-2 border-l-0 flex flex-col items-center justify-center gap-2 transition-all duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
          isOpen
            ? 'bg-gradient-to-b from-[#1E1B4B] via-[#312E81] to-[#1E293B] border-amber-400 text-amber-200 shadow-[6px_0_24px_rgba(30,27,75,0.55)]'
            : 'bg-gradient-to-b from-[#FFFFFF] via-[#F8FAFC] to-[#EEF2FF] hover:from-[#FFFFFF] hover:to-[#FEF3C7] border-amber-400 hover:border-amber-500 text-slate-950 shadow-[6px_0_24px_rgba(15,23,42,0.45)] hover:w-12'
        }`}
      >
        {/* Subtle Gold/Indigo Dock Accent Strip (kept thin decorative inner bar, not border-l-4) */}
        <span
          aria-hidden="true"
          className={`absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full transition-colors ${
            isOpen
              ? 'bg-amber-400'
              : 'bg-gradient-to-b from-[#312E81] via-[#4F46E5] to-[#D97706]'
          }`}
        />

        {/* Icon Badge */}
        <span
          className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
            isOpen
              ? 'bg-amber-400 text-slate-950 shadow-sm'
              : 'bg-[#312E81] text-amber-300 shadow-[0_2px_8px_rgba(49,46,129,0.35)]'
          }`}
        >
          {isOpen ? (
            <Minimize2 className="w-4 h-4" />
          ) : (
            <MessageCircleQuestion className="w-4 h-4" />
          )}
        </span>

        {/* Crisp High-Contrast Vertical Label */}
        <span
          className={`[writing-mode:vertical-rl] rotate-180 text-[11px] font-display font-bold tracking-wider whitespace-nowrap leading-none select-none ${
            isOpen ? 'text-amber-200' : 'text-[#1E1B4B] group-hover:text-slate-950'
          }`}
        >
          {isOpen ? 'Hide' : 'Help · مدد'}
        </span>
      </button>

      {/* High-Contrast Daylight Studio Drawer (Clearly Separated from Dark Stadium Front Page) */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="CricSphere Help Assistant"
          className="pointer-events-auto ml-2 w-[min(365px,calc(100vw-56px))] max-h-[min(510px,82dvh)] flex flex-col rounded-2xl bg-[#F8FAFC] border-2 border-amber-400/90 ring-1 ring-slate-900/20 shadow-[0_24px_64px_rgba(2,6,23,0.75)] overflow-hidden text-slate-900"
        >
          {/* Distinct Royal Indigo & Amber-Gold Broadcast Header */}
          <header className="px-3.5 py-3 bg-gradient-to-r from-[#1E1B4B] via-[#312E81] to-[#1E293B] border-b-2 border-amber-400/80 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-[0_2px_10px_rgba(251,191,36,0.4)]">
                <MessageCircleQuestion className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[13px] font-display font-bold text-white leading-tight truncate">
                  CricSphere Help · مددگار
                </h2>
                <p className="text-[11px] font-medium text-amber-200 leading-tight truncate">
                  {!isOnline ? 'Offline Guide Mode' : 'Urdu & English Assistant'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <div
                className="flex items-center rounded-lg bg-indigo-950/80 border border-indigo-300/30 p-0.5 text-[11px] font-semibold"
                role="group"
                aria-label="Reply language"
              >
                <button
                  type="button"
                  onClick={() => setLanguage('auto')}
                  className={`px-2 py-1 rounded-md transition whitespace-nowrap ${
                    language === 'auto'
                      ? 'bg-amber-400 text-slate-950 font-bold shadow-xs'
                      : 'text-indigo-100 hover:text-white'
                  }`}
                >
                  Auto
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('ur')}
                  className={`px-2 py-1 rounded-md transition whitespace-nowrap ${
                    language === 'ur'
                      ? 'bg-amber-400 text-slate-950 font-bold shadow-xs'
                      : 'text-indigo-100 hover:text-white'
                  }`}
                >
                  اردو
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2 py-1 rounded-md transition whitespace-nowrap ${
                    language === 'en'
                      ? 'bg-amber-400 text-slate-950 font-bold shadow-xs'
                      : 'text-indigo-100 hover:text-white'
                  }`}
                >
                  EN
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowSlidesBrowser((v) => !v)}
                title="Browse all visual guide slides"
                aria-label="Browse all visual guide slides"
                className={`px-2 h-8 rounded-lg flex items-center gap-1 text-[11px] font-bold transition ${
                  showSlidesBrowser
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-indigo-100 hover:text-white hover:bg-white/15'
                }`}
              >
                <Presentation className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Slides</span>
              </button>

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-indigo-100 hover:text-white hover:bg-white/15 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Minimize help bot"
                aria-label="Minimize help bot"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-indigo-100 hover:text-white hover:bg-white/15 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Ultra-Legible Cool Alabaster Messages Body */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3 bg-[#EEF2F7]">
            {!isOnline && (
              <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-medium flex items-center gap-2 shadow-xs">
                <WifiOff className="w-4 h-4 shrink-0 text-amber-700" />
                <span dir="auto" className="leading-relaxed">
                  آف لائن موڈ — بنیادی یوزر گائیڈ دستیاب ہے
                </span>
              </div>
            )}

            {showSlidesBrowser ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSlidesBrowser(false)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#312E81] hover:underline"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>{language === 'en' ? 'Back to Chat' : 'واپس چیٹ'}</span>
                  </button>
                  <div className="flex items-center gap-1 text-[11px] font-bold">
                    {(['all', 'board', 'app'] as const).map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => setSlidesScopeFilter(sc)}
                        className={`px-2 py-0.5 rounded-md transition ${
                          slidesScopeFilter === sc
                            ? 'bg-[#312E81] text-amber-300'
                            : 'bg-white border border-slate-300 text-slate-700'
                        }`}
                      >
                        {sc === 'all' ? 'All' : sc === 'board' ? 'Board' : 'App'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  {PRESENTATION_DECK.filter(
                    (s) => slidesScopeFilter === 'all' || s.scope === slidesScopeFilter
                  ).map((slide) => {
                    const useUr = language !== 'en';
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        dir={useUr ? 'rtl' : 'ltr'}
                        onClick={() => openSlideInChat(slide)}
                        className="w-full text-start p-2.5 rounded-xl bg-white hover:bg-indigo-50 border border-slate-300 hover:border-indigo-500 transition flex items-center gap-2.5 shadow-xs"
                      >
                        <span
                          className={`w-8 h-8 rounded-xl bg-gradient-to-br ${slide.accent} text-slate-950 flex items-center justify-center shrink-0`}
                        >
                          <PresentationIcon icon={slide.icon} className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[12px] font-black text-slate-900 truncate">
                            {useUr ? slide.title.ur : slide.title.en}
                          </div>
                          <div className="text-[10px] text-slate-600 truncate">
                            {useUr ? slide.tagline.ur : slide.tagline.en}
                          </div>
                        </div>
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                          {slide.scope}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : messages.length === 0 ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-white border border-indigo-200/90 shadow-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[#312E81] text-xs font-bold">
                      <BookOpen className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Assalam-o-Alaikum · Help Bot</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSlidesBrowser(true)}
                      className="px-2 py-1 rounded-lg bg-[#312E81] text-amber-300 text-[10px] font-black flex items-center gap-1"
                    >
                      <Presentation className="w-3 h-3" />
                      <span>All Slides</span>
                    </button>
                  </div>
                  <p dir="rtl" className="text-[13px] font-medium text-slate-900 leading-[1.7]">
                    ایپ یا بورڈ کے کسی بھی فنکشن کا پوچھیں — میں فوراً اس کی آسان پریزینٹیشن سلائیڈ دکھا دوں گا۔
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-slate-700 px-0.5 flex items-center justify-between">
                    <span>Quick Topics · فوری پریزینٹیشن</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {STARTER_QUESTIONS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        dir={item.dir}
                        onClick={() => void sendMessage(item.prompt)}
                        className="w-full text-start px-3.5 py-2.5 rounded-xl bg-white hover:bg-indigo-50 border border-slate-300 hover:border-indigo-500 text-[13px] font-semibold text-slate-900 hover:text-[#1E1B4B] transition shadow-xs min-h-[44px] leading-[1.55]"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[94%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-[1.68] whitespace-pre-wrap break-words ${
                        isUser
                          ? 'bg-[#312E81] text-white font-medium rounded-br-sm shadow-sm'
                          : 'bg-white border border-slate-300 text-slate-900 rounded-bl-sm shadow-xs'
                      }`}
                    >
                      {!isUser && (
                        <div className="text-[11px] font-bold text-indigo-700 mb-1 flex items-center justify-between gap-2">
                          <span>
                            {msg.isOfflineGuide
                              ? 'Guide Slide · آسان رہنمائی'
                              : 'CricSphere Assistant'}
                          </span>
                          {msg.slides && msg.slides.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setShowSlidesBrowser(true)}
                              className="text-[10px] font-bold text-amber-700 hover:underline"
                            >
                              All Slides
                            </button>
                          )}
                        </div>
                      )}
                      <div dir="auto">{msg.text}</div>
                      {!isUser &&
                        msg.slides &&
                        msg.slides.map((sl) => (
                          <ChatPresentationCard
                            key={`${msg.id}_${sl.id}`}
                            slide={sl}
                            lang={msg.slideLang || (language === 'en' ? 'en' : 'ur')}
                          />
                        ))}
                    </div>
                  </div>
                );
              })
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-white border border-indigo-200 text-xs font-semibold text-[#312E81] shadow-xs">
                  <span dir="auto">جواب تیار ہو رہا ہے... Thinking...</span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-xs font-medium flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span dir="auto" className="leading-relaxed">
                    {errorMsg}
                  </span>
                </div>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastFailedPrompt, true)}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold text-[11px] shrink-0 hover:bg-rose-700 transition"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Crisp White High-Contrast Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-slate-300 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              dir="auto"
              maxLength={1500}
              placeholder={
                language === 'ur'
                  ? 'یہاں سوال لکھیں...'
                  : language === 'en'
                  ? 'Ask about any feature...'
                  : 'سوال لکھیں / Ask...'
              }
              className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-slate-300 focus:border-[#312E81] focus:bg-white focus:outline-none text-[13px] font-medium text-slate-950 placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label="Send help message"
              className="min-w-[44px] min-h-[42px] px-3 rounded-xl bg-[#312E81] hover:bg-[#1E1B4B] disabled:opacity-40 text-amber-300 font-bold flex items-center justify-center transition shrink-0 shadow-sm"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
};
