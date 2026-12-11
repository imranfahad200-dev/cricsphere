import React, { useEffect, useRef, useState } from 'react';
import {
  HelpCircle,
  MessageSquare,
  Send,
  X,
  RotateCcw,
  WifiOff,
  AlertCircle,
  Sparkles,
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

  const positionClass = isImmersiveScoringMode
    ? 'bottom-3 right-3 lg:bottom-5 lg:right-5'
    : 'bottom-20 right-3.5 lg:bottom-6 lg:right-6';

  return (
    <div className={`fixed z-40 ${positionClass} flex flex-col items-end`}>
      {isOpen && (
        <section
          role="dialog"
          aria-label="CricSphere Help Chatbot"
          className="mb-3 w-[calc(100vw-24px)] sm:w-[390px] max-h-[min(560px,76dvh)] flex flex-col rounded-2xl bg-[#071128] border border-slate-700/85 shadow-2xl overflow-hidden text-slate-100"
        >
          {/* Header */}
          <header className="px-3.5 py-2.5 bg-[#040B1C] border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-white leading-tight truncate">
                  CricSphere Help · مددگار
                </h2>
                <p className="text-[11px] text-slate-400 leading-tight truncate">
                  {!isOnline ? 'Offline Guide · آف لائن' : 'Urdu & English App Guide'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {/* Language Switch */}
              <div
                className="flex items-center rounded-lg bg-slate-900 border border-slate-700/80 p-0.5 text-[11px] font-semibold"
                role="group"
                aria-label="Reply language"
              >
                <button
                  type="button"
                  onClick={() => setLanguage('auto')}
                  className={`px-2 py-1 rounded-md transition ${
                    language === 'auto'
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Auto
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('ur')}
                  className={`px-2 py-1 rounded-md transition ${
                    language === 'ur'
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  اردو
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2 py-1 rounded-md transition ${
                    language === 'en'
                      ? 'bg-emerald-500 text-slate-950 font-bold'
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
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close help chat"
                aria-label="Close help chat"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Messages Body */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 bg-[#071128]">
            {!isOnline && (
              <div className="px-3 py-2 rounded-xl bg-amber-950/50 border border-amber-500/35 text-amber-200 text-xs flex items-center gap-2">
                <WifiOff className="w-4 h-4 shrink-0 text-amber-400" />
                <span dir="auto">
                  آپ آف لائن ہیں — بنیادی یوزر گائیڈ دستیاب ہے؛ آن لائن ہونے پر مکمل AI مدد فعال ہوگی۔
                </span>
              </div>
            )}

            {messages.length === 0 ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Assalam-o-Alaikum! Welcome to CricSphere</span>
                  </div>
                  <p dir="rtl" className="text-xs text-slate-200 leading-relaxed">
                    ایپ استعمال کرنے میں کسی بھی مدد کے لیے اردو یا انگلش میں سوال پوچھیں — مثلاً لائیو سکورنگ، سکور کارڈ PDF/تصویر شیئرنگ، ٹورنامنٹ، کرکٹ بورڈز یا آف لائن سِنک۔
                  </p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Ask anything in English, Urdu, or Roman Urdu for instant step-by-step guidance.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-400 px-0.5">
                    Quick Questions · فوری سوالات
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {STARTER_QUESTIONS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        dir={item.dir}
                        onClick={() => void sendMessage(item.prompt)}
                        className="w-full text-start px-3 py-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/45 text-xs text-slate-200 transition min-h-[40px]"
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
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap break-words ${
                        isUser
                          ? 'bg-emerald-500 text-slate-950 font-medium rounded-br-md'
                          : 'bg-slate-900 border border-slate-800 text-slate-100 rounded-bl-md'
                      }`}
                    >
                      {msg.isOfflineGuide && (
                        <div className="text-[10px] font-bold text-amber-300 mb-1">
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
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-md bg-slate-900 border border-slate-800 text-xs text-slate-300">
                  <span dir="auto">جواب تیار ہو رہا ہے... Thinking...</span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span dir="auto">{errorMsg}</span>
                </div>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastFailedPrompt, true)}
                    className="px-2.5 py-1 rounded-lg bg-rose-500 text-white font-semibold text-[11px] shrink-0 hover:bg-rose-400 transition"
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
            className="p-2.5 bg-[#040B1C] border-t border-slate-800 flex items-center gap-2 shrink-0"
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
                  ? 'یہاں اردو یا انگلش میں سوال لکھیں...'
                  : language === 'en'
                  ? 'Ask how to use any feature...'
                  : 'سوال لکھیں یا Ask in English...'
              }
              className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 focus:border-emerald-400 focus:outline-none text-xs text-white placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label="Send help message"
              className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 disabled:hover:bg-emerald-500 text-slate-950 font-bold flex items-center justify-center transition shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Compact Corner Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close Help Chatbot' : 'Open Help Chatbot (Urdu & English)'}
        className="min-h-[48px] px-3.5 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-xl border border-emerald-300/60 flex items-center gap-2 transition-transform active:scale-95"
      >
        {isOpen ? (
          <>
            <X className="w-4 h-4" />
            <span>Close</span>
          </>
        ) : (
          <>
            <HelpCircle className="w-4 h-4" />
            <span>Help · مدد</span>
          </>
        )}
      </button>
    </div>
  );
};
