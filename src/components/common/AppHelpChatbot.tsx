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
} from 'lucide-react';
import { UserAccount } from '../../types';

export type ChatLanguageMode = 'auto' | 'ur' | 'en';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isOfflineGuide?: boolean;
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
    id: 'live-match',
    label: 'لائیو میچ اور سکورنگ کیسے شروع کریں؟',
    prompt: 'لائیو میچ اور بال بائی بال سکورنگ کیسے شروع کریں؟',
    dir: 'rtl',
  },
  {
    id: 'scorecard-share',
    label: 'سکور کارڈ PDF یا تصویر کیسے شیئر کریں؟',
    prompt: 'میچ کا مکمل سکور کارڈ PDF یا تصویر (Image) میں کیسے ڈاؤن لوڈ اور شیئر کریں؟',
    dir: 'rtl',
  },
  {
    id: 'offline-sync',
    label: 'آف لائن موڈ اور آٹو اپلوڈ کیسے کام کرتا ہے؟',
    prompt: 'CricSphere آف لائن کیسے کام کرتا ہے اور آن لائن ہونے پر ڈیٹا سرور پر کیسے اپلوڈ ہوتا ہے؟',
    dir: 'rtl',
  },
  {
    id: 'tournaments-boards',
    label: 'How do I create a Tournament or Board?',
    prompt: 'How do I create a Tournament, League, or view Cricket Boards & Officials?',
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

    const currentlyOnline =
      isOnline && (typeof navigator === 'undefined' || navigator.onLine !== false);

    if (!currentlyOnline) {
      const offlineReply: ChatMessage = {
        id: `m_${Date.now()}_offline`,
        role: 'model',
        text: getBuiltInOfflineGuide(trimmed, language),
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
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, modelMsg]);
    } catch {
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const handleReset = () => {
    setMessages([]);
    setErrorMsg(null);
    setLastFailedPrompt(null);
  };

  return (
    <div
      className={`fixed z-40 left-0 top-1/2 -translate-y-1/2 flex items-center pointer-events-none ${
        isOpen ? '!z-50' : ''
      }`}
    >
      {/* Minimized Edge-Docked Vertical Tab on the Far Left Middle */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Minimize Help Bot' : 'Open Help Bot (Urdu & English)'}
        className={`pointer-events-auto group relative min-h-[48px] w-9 sm:w-10 py-2.5 px-1 rounded-l-none rounded-r-2xl border border-l-0 flex flex-col items-center justify-center gap-2 transition-all duration-200 active:scale-95 backdrop-blur-xl ${
          isOpen
            ? 'bg-gradient-to-b from-emerald-500 via-teal-500 to-cyan-500 border-emerald-300/80 text-slate-950 shadow-[4px_0_24px_rgba(16,185,129,0.45)]'
            : 'bg-gradient-to-b from-[#081726]/95 via-[#071220]/95 to-[#0b1f2c]/95 hover:from-[#0b2336] hover:to-[#0f2b3a] border-cyan-400/40 hover:border-emerald-400/75 text-slate-100 shadow-[4px_0_22px_rgba(6,182,212,0.22)] hover:w-11'
        }`}
      >
        {/* Subtle Luminous Side Accent Strip */}
        <span
          aria-hidden="true"
          className={`absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full transition-colors ${
            isOpen
              ? 'bg-slate-950/70'
              : 'bg-gradient-to-b from-emerald-400 via-cyan-400 to-teal-300'
          }`}
        />

        {/* Icon Badge */}
        <span
          className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
            isOpen
              ? 'bg-slate-950/15 text-slate-950'
              : 'bg-gradient-to-br from-emerald-400 via-teal-400 to-cyan-400 text-slate-950 shadow-[0_2px_10px_rgba(16,185,129,0.35)]'
          }`}
        >
          {isOpen ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <MessageCircleQuestion className="w-3.5 h-3.5" />
          )}
        </span>

        {/* Compact Vertical Docked Label */}
        <span
          className={`[writing-mode:vertical-rl] rotate-180 text-[10px] font-display font-bold tracking-wider whitespace-nowrap leading-none select-none ${
            isOpen ? 'text-slate-950' : 'text-cyan-100 group-hover:text-emerald-300'
          }`}
        >
          {isOpen ? 'Hide' : 'Help · مدد'}
        </span>
      </button>

      {/* Modernized Expandable Help Drawer docked next to the Left Edge Tab */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="CricSphere Help Assistant"
          className="pointer-events-auto ml-2 w-[min(335px,calc(100vw-54px))] max-h-[min(460px,78dvh)] flex flex-col rounded-2xl bg-[#07111E]/95 backdrop-blur-2xl border border-cyan-400/35 shadow-[0_20px_56px_rgba(2,12,24,0.82)] overflow-hidden text-slate-100"
        >
          {/* Modern Gradient Header */}
          <header className="px-3.5 py-2.5 bg-gradient-to-r from-[#09192C] via-[#0B2234] to-[#081624] border-b border-cyan-500/20 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950 flex items-center justify-center shrink-0 shadow-[0_2px_10px_rgba(16,185,129,0.35)]">
                <MessageCircleQuestion className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xs font-display font-bold text-white leading-tight truncate">
                  CricSphere Help · مددگار
                </h2>
                <p className="text-[10px] text-emerald-300/90 leading-tight truncate">
                  {!isOnline ? 'Offline Guide' : 'Urdu & English Assistant'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <div
                className="flex items-center rounded-lg bg-slate-950/80 border border-slate-700/80 p-0.5 text-[10px] font-semibold"
                role="group"
                aria-label="Reply language"
              >
                <button
                  type="button"
                  onClick={() => setLanguage('auto')}
                  className={`px-1.5 py-0.5 rounded-md transition ${
                    language === 'auto'
                      ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Auto
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('ur')}
                  className={`px-1.5 py-0.5 rounded-md transition ${
                    language === 'ur'
                      ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  اردو
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-1.5 py-0.5 rounded-md transition ${
                    language === 'en'
                      ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  EN
                </button>
              </div>

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Minimize help bot"
                aria-label="Minimize help bot"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </header>

          {/* Messages Body */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5 bg-[#060F1A]">
            {!isOnline && (
              <div className="px-2.5 py-1.5 rounded-lg bg-amber-950/50 border border-amber-400/35 text-amber-200 text-[11px] flex items-center gap-2">
                <WifiOff className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                <span dir="auto">
                  آف لائن موڈ — بنیادی یوزر گائیڈ دستیاب ہے
                </span>
              </div>
            )}

            {messages.length === 0 ? (
              <div className="space-y-2.5">
                <div className="p-3 rounded-xl bg-gradient-to-br from-[#0D1E31] to-[#0A1828] border border-cyan-500/20 space-y-1">
                  <div className="flex items-center gap-1.5 text-emerald-300 text-[11px] font-semibold">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Assalam-o-Alaikum · Help Bot</span>
                  </div>
                  <p dir="rtl" className="text-[11px] text-slate-200 leading-relaxed">
                    ایپ کے بارے میں اردو یا انگلش میں کوئی بھی سوال پوچھیں۔
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[10px] font-medium text-slate-400 px-0.5">
                    Quick Topics · فوری رہنمائی
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {STARTER_QUESTIONS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        dir={item.dir}
                        onClick={() => void sendMessage(item.prompt)}
                        className="w-full text-start px-3 py-2 rounded-xl bg-[#0B1726] hover:bg-[#112338] border border-slate-800 hover:border-emerald-400/45 text-[11px] text-slate-100 transition min-h-[38px]"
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
                      className={`max-w-[88%] rounded-2xl px-3 py-2 text-[11px] leading-relaxed whitespace-pre-wrap break-words ${
                        isUser
                          ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-semibold rounded-br-sm shadow-sm'
                          : 'bg-[#0C192A] border border-slate-800 text-slate-100 rounded-bl-sm'
                      }`}
                    >
                      {msg.isOfflineGuide && (
                        <div className="text-[10px] font-bold text-emerald-300 mb-0.5">
                          Offline Guide · آف لائن گائیڈ
                        </div>
                      )}
                      <div dir="auto">{msg.text}</div>
                    </div>
                  </div>
                );
              })
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div className="px-3 py-2 rounded-2xl rounded-bl-sm bg-[#0C192A] border border-slate-800 text-[11px] text-cyan-200">
                  <span dir="auto">جواب تیار ہو رہا ہے... Thinking...</span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-[11px] flex items-start justify-between gap-2">
                <div className="flex items-start gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <span dir="auto">{errorMsg}</span>
                </div>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastFailedPrompt, true)}
                    className="px-2 py-1 rounded-md bg-rose-500 text-white font-semibold text-[10px] shrink-0 hover:bg-rose-400 transition"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Modern Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-2.5 bg-[#081322] border-t border-cyan-500/20 flex items-center gap-1.5 shrink-0"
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
                  ? 'سوال لکھیں...'
                  : language === 'en'
                  ? 'Ask about any feature...'
                  : 'سوال لکھیں / Ask...'
              }
              className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl bg-[#0D1C2E] border border-slate-700/80 focus:border-emerald-400 focus:outline-none text-xs text-white placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label="Send help message"
              className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 disabled:opacity-45 text-slate-950 font-bold flex items-center justify-center transition shrink-0 shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
};
