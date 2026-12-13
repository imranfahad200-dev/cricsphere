import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  X,
  RotateCcw,
  WifiOff,
  AlertCircle,
  BookOpen,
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
      className={`fixed z-40 right-3 bottom-[calc(var(--bottom-nav-height,62px)+env(safe-area-inset-bottom,0px)+10px)] lg:bottom-5 lg:right-5 flex flex-col items-end ${
        isOpen ? '!z-50' : ''
      }`}
    >
      {isOpen && (
        <section
          role="dialog"
          aria-label="CricSphere Classic Help Desk"
          className="mb-2 w-[calc(100vw-24px)] sm:w-[325px] max-h-[min(420px,62dvh)] flex flex-col rounded-xl bg-[#0B1325] border border-[#C8A45D]/55 shadow-[0_18px_48px_rgba(2,6,23,0.78)] overflow-hidden text-[#F5EFE2]"
        >
          {/* Classic Editorial Header */}
          <header className="px-3 py-2 bg-[#070D1B] border-b border-[#C8A45D]/30 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[#121D36] border border-[#C8A45D]/60 text-[#E6C77D] flex items-center justify-center shrink-0 font-serif font-bold text-xs">
                ?
              </div>
              <div className="min-w-0">
                <h2 className="text-xs font-serif font-bold text-[#FAF3E3] leading-tight truncate tracking-wide">
                  CricSphere Help · مددگار
                </h2>
                <p className="text-[10px] text-[#C8A45D] leading-tight truncate">
                  {!isOnline ? 'Offline Guide' : 'Urdu & English'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <div
                className="flex items-center rounded-md bg-[#111B33] border border-[#C8A45D]/30 p-0.5 text-[10px] font-semibold"
                role="group"
                aria-label="Reply language"
              >
                <button
                  type="button"
                  onClick={() => setLanguage('auto')}
                  className={`px-1.5 py-0.5 rounded transition ${
                    language === 'auto'
                      ? 'bg-[#C8A45D] text-[#080F1E] font-bold'
                      : 'text-[#D6CCB8] hover:text-white'
                  }`}
                >
                  Auto
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('ur')}
                  className={`px-1.5 py-0.5 rounded transition ${
                    language === 'ur'
                      ? 'bg-[#C8A45D] text-[#080F1E] font-bold'
                      : 'text-[#D6CCB8] hover:text-white'
                  }`}
                >
                  اردو
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-1.5 py-0.5 rounded transition ${
                    language === 'en'
                      ? 'bg-[#C8A45D] text-[#080F1E] font-bold'
                      : 'text-[#D6CCB8] hover:text-white'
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
                  className="w-7 h-7 rounded-md flex items-center justify-center text-[#C8A45D]/80 hover:text-white hover:bg-white/10 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close help desk"
                aria-label="Close help desk"
                className="w-7 h-7 rounded-md flex items-center justify-center text-[#C8A45D]/80 hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </header>

          {/* Messages Body */}
          <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5 bg-[#0B1325]">
            {!isOnline && (
              <div className="px-2.5 py-1.5 rounded-lg bg-amber-950/50 border border-[#C8A45D]/40 text-amber-200 text-[11px] flex items-center gap-2">
                <WifiOff className="w-3.5 h-3.5 shrink-0 text-[#E6C77D]" />
                <span dir="auto">
                  آف لائن موڈ — بنیادی یوزر گائیڈ دستیاب ہے
                </span>
              </div>
            )}

            {messages.length === 0 ? (
              <div className="space-y-2.5">
                <div className="p-2.5 rounded-lg bg-[#111B33] border border-[#C8A45D]/25 space-y-1">
                  <div className="flex items-center gap-1.5 text-[#E6C77D] text-[11px] font-serif font-semibold">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Assalam-o-Alaikum · App Concierge</span>
                  </div>
                  <p dir="rtl" className="text-[11px] text-[#EFE7D6] leading-relaxed">
                    ایپ کے بارے میں اردو یا انگلش میں کوئی بھی سوال پوچھیں۔
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] font-medium text-[#B8AE98] px-0.5">
                    Quick Topics · فوری رہنمائی
                  </div>
                  <div className="grid grid-cols-1 gap-1">
                    {STARTER_QUESTIONS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        dir={item.dir}
                        onClick={() => void sendMessage(item.prompt)}
                        className="w-full text-start px-2.5 py-2 rounded-lg bg-[#111B33] hover:bg-[#192646] border border-[#C8A45D]/25 hover:border-[#C8A45D]/60 text-[11px] text-[#F5EFE2] transition min-h-[36px]"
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
                      className={`max-w-[88%] rounded-xl px-3 py-2 text-[11px] leading-relaxed whitespace-pre-wrap break-words ${
                        isUser
                          ? 'bg-[#C8A45D] text-[#080F1E] font-semibold rounded-br-sm'
                          : 'bg-[#121D36] border border-[#C8A45D]/25 text-[#F5EFE2] rounded-bl-sm'
                      }`}
                    >
                      {msg.isOfflineGuide && (
                        <div className="text-[10px] font-bold text-[#E6C77D] mb-0.5">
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
                <div className="px-3 py-2 rounded-xl rounded-bl-sm bg-[#121D36] border border-[#C8A45D]/25 text-[11px] text-[#D6CCB8]">
                  <span dir="auto">جواب تیار ہو رہا ہے... Thinking...</span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-2 rounded-lg bg-rose-950/60 border border-rose-500/40 text-rose-200 text-[11px] flex items-start justify-between gap-2">
                <div className="flex items-start gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <span dir="auto">{errorMsg}</span>
                </div>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastFailedPrompt, true)}
                    className="px-2 py-1 rounded bg-rose-500 text-white font-semibold text-[10px] shrink-0 hover:bg-rose-400 transition"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-2 bg-[#070D1B] border-t border-[#C8A45D]/30 flex items-center gap-1.5 shrink-0"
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
              className="flex-1 min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#111B33] border border-[#C8A45D]/30 focus:border-[#C8A45D] focus:outline-none text-xs text-[#FAF3E3] placeholder:text-[#988E7B]"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label="Send help message"
              className="min-w-[38px] min-h-[38px] px-2.5 rounded-lg bg-[#C8A45D] hover:bg-[#D9B76F] disabled:opacity-45 text-[#080F1E] font-bold flex items-center justify-center transition shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </section>
      )}

      {/* Compact Classic Medallion Corner Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close Help Desk' : 'Open Help Desk (Urdu & English)'}
        className="min-h-[48px] px-2.5 py-1.5 rounded-xl bg-[#0B1325]/95 hover:bg-[#131E3A] text-[#FAF3E3] border border-[#C8A45D]/65 ring-1 ring-[#C8A45D]/20 shadow-[0_8px_22px_rgba(2,6,23,0.65)] backdrop-blur-sm flex items-center gap-1.5 transition-transform active:scale-95"
      >
        {isOpen ? (
          <>
            <X className="w-3.5 h-3.5 text-[#E6C77D]" />
            <span className="text-[11px] font-serif font-semibold tracking-wide">Close</span>
          </>
        ) : (
          <>
            <span className="w-5 h-5 rounded-md bg-[#162242] border border-[#C8A45D]/60 text-[#E6C77D] font-serif font-bold text-[11px] flex items-center justify-center shrink-0">
              ?
            </span>
            <span className="text-[11px] font-serif font-semibold tracking-wide text-[#F5EFE2]">
              Help · مدد
            </span>
          </>
        )}
      </button>
    </div>
  );
};
