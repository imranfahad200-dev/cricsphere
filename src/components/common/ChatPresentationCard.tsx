import React, { useState } from 'react';
import { PresentationSlide } from '../../data/featurePresentationData';
import { PresentationIcon } from '../boards/BoardPresentationView';
import { ArrowLeft, ArrowRight, Lightbulb, ListChecks } from 'lucide-react';

interface ChatPresentationCardProps {
  slide: PresentationSlide;
  lang: 'ur' | 'en';
}

export const ChatPresentationCard: React.FC<ChatPresentationCardProps> = ({ slide, lang }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [expanded, setExpanded] = useState(false);

  const isUr = lang === 'ur';
  const dir = isUr ? 'rtl' : 'ltr';
  const safeIdx = Math.min(stepIdx, Math.max(0, slide.steps.length - 1));
  const step = slide.steps[safeIdx];

  return (
    <div
      dir={dir}
      className="mt-2 rounded-2xl bg-[#F8FAFC] border border-indigo-200 shadow-sm overflow-hidden text-slate-900"
    >
      {/* Top Color Header */}
      <div className={`px-3 py-2.5 bg-gradient-to-r ${slide.accent} text-slate-950 flex items-center justify-between gap-2`}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-xl bg-white/85 flex items-center justify-center shrink-0 shadow-xs">
            <PresentationIcon icon={slide.icon} className="w-4 h-4 text-slate-900" />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-black leading-tight truncate">
              {isUr ? slide.title.ur : slide.title.en}
            </div>
            <div className="text-[10px] font-bold opacity-85 truncate">
              {isUr ? slide.whoCanUse.ur : slide.whoCanUse.en}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="px-2 py-1 rounded-lg bg-white/85 hover:bg-white text-[10px] font-black text-slate-900 flex items-center gap-1 shrink-0"
        >
          <ListChecks className="w-3 h-3" />
          <span>{expanded ? (isUr ? 'سلائیڈ' : 'Slide') : isUr ? 'سب' : 'All'}</span>
        </button>
      </div>

      {/* Body */}
      <div className="p-3 space-y-2.5">
        <p className="text-[11px] font-semibold text-slate-700 leading-relaxed">
          {isUr ? slide.tagline.ur : slide.tagline.en}
        </p>

        {expanded ? (
          <div className="space-y-1.5">
            {slide.steps.map((st, idx) => (
              <div
                key={idx}
                className="p-2 rounded-xl bg-white border border-slate-200 flex items-start gap-2"
              >
                <span
                  className="w-5 h-5 rounded-md text-slate-950 font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5 tabular-nums"
                  style={{ backgroundColor: `${slide.accentHex}33` }}
                >
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-black text-slate-900 leading-snug">
                    {isUr ? st.title.ur : st.title.en}
                  </div>
                  <div className="text-[11px] text-slate-600 leading-relaxed">
                    {isUr ? st.detail.ur : st.detail.en}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          step && (
            <div className="space-y-2">
              <div className="flex items-center gap-1">
                {slide.steps.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setStepIdx(i)}
                    className={`flex-1 h-1.5 rounded-full transition-all ${
                      i <= safeIdx ? '' : 'bg-slate-200'
                    }`}
                    style={i <= safeIdx ? { backgroundColor: slide.accentHex } : undefined}
                    aria-label={`Step ${i + 1}`}
                  />
                ))}
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black text-indigo-700 tabular-nums">
                    {isUr
                      ? `مرحلہ ${safeIdx + 1} از ${slide.steps.length}`
                      : `Step ${safeIdx + 1} of ${slide.steps.length}`}
                  </span>
                  {step.badge && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-black">
                      {isUr ? step.badge.ur : step.badge.en}
                    </span>
                  )}
                </div>
                <div className="text-[12px] font-black text-slate-950 leading-snug">
                  {isUr ? step.title.ur : step.title.en}
                </div>
                <p className="text-[11px] text-slate-700 leading-relaxed">
                  {isUr ? step.detail.ur : step.detail.en}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={safeIdx === 0}
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                  className="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 disabled:opacity-40 text-[10px] font-bold text-slate-900 flex items-center gap-1"
                >
                  {isUr ? <ArrowRight className="w-3 h-3" /> : <ArrowLeft className="w-3 h-3" />}
                  <span>{isUr ? 'پیچھے' : 'Prev'}</span>
                </button>
                <button
                  type="button"
                  disabled={safeIdx >= slide.steps.length - 1}
                  onClick={() => setStepIdx((i) => Math.min(slide.steps.length - 1, i + 1))}
                  className="px-2.5 py-1 rounded-lg bg-[#312E81] hover:bg-[#1E1B4B] disabled:opacity-40 text-[10px] font-bold text-amber-300 flex items-center gap-1"
                >
                  <span>{isUr ? 'اگلا مرحلہ' : 'Next'}</span>
                  {isUr ? <ArrowLeft className="w-3 h-3" /> : <ArrowRight className="w-3 h-3" />}
                </button>
              </div>
            </div>
          )
        )}

        {/* Quick Tip */}
        <div className="px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-[10px] text-amber-950 flex items-start gap-1.5 leading-relaxed">
          <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
          <span>{isUr ? slide.tip.ur : slide.tip.en}</span>
        </div>
      </div>
    </div>
  );
};
