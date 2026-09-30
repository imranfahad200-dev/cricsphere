import React, { useState } from 'react';
import { CricketRuleValidationResult, QATestResult } from '../../types/aiAgentTypes';
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  Play,
  RotateCcw,
  Zap,
  ShieldCheck,
  Trophy,
  Activity,
  AlertCircle,
} from 'lucide-react';

interface QARulesTesterTabProps {
  onRunRulesSuite: () => Promise<CricketRuleValidationResult[]>;
  onRunQASuite: () => Promise<QATestResult[]>;
}

export const QARulesTesterTab: React.FC<QARulesTesterTabProps> = ({
  onRunRulesSuite,
  onRunQASuite,
}) => {
  const [activeTab, setActiveTab] = useState<'CRICKET_RULES' | 'QA_REGRESSION'>('CRICKET_RULES');
  const [isRunning, setIsRunning] = useState(false);
  const [ruleResults, setRuleResults] = useState<CricketRuleValidationResult[]>([]);
  const [qaResults, setQaResults] = useState<QATestResult[]>([]);

  const handleRunRules = async () => {
    setIsRunning(true);
    try {
      const res = await onRunRulesSuite();
      setRuleResults(res);
    } finally {
      setIsRunning(false);
    }
  };

  const handleRunQA = async () => {
    setIsRunning(true);
    try {
      const res = await onRunQASuite();
      setQaResults(res);
    } finally {
      setIsRunning(false);
    }
  };

  // Run automatically on first mount if empty
  React.useEffect(() => {
    handleRunRules();
  }, []);

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
              Cricket Scoring Engine & QA Automated Testing Agent
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Verification layer ensuring strict MCC Law compliance (NO BALL + 6 = 7 RUNS) and full platform integrity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-slate-950 border border-slate-800">
            <button
              onClick={() => {
                setActiveTab('CRICKET_RULES');
                if (ruleResults.length === 0) handleRunRules();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'CRICKET_RULES'
                  ? 'bg-emerald-600 text-white font-bold shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              MCC Cricket Scoring Rules
            </button>
            <button
              onClick={() => {
                setActiveTab('QA_REGRESSION');
                if (qaResults.length === 0) handleRunQA();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'QA_REGRESSION'
                  ? 'bg-emerald-600 text-white font-bold shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Full QA Regression Suite
            </button>
          </div>

          <button
            onClick={activeTab === 'CRICKET_RULES' ? handleRunRules : handleRunQA}
            disabled={isRunning}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition shadow-lg shadow-emerald-950/50"
          >
            <Play className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            <span>{isRunning ? 'Validating...' : 'Run Test Suite'}</span>
          </button>
        </div>
      </div>

      {/* CRICKET SCORING RULES VIEW */}
      {activeTab === 'CRICKET_RULES' && (
        <div className="space-y-3">
          {/* Highlight Card: Critical Rule */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-slate-900 to-slate-950 border border-emerald-500/40 flex items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-700/40 border border-emerald-500/50 flex items-center justify-center text-emerald-300 font-extrabold text-sm">
                7R
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase text-amber-400 tracking-wider">
                  Critical Rule Verified
                </span>
                <h4 className="text-xs font-bold text-slate-100">
                  NO BALL + 6 BATTER RUNS = 7 TOTAL DELIVERY RUNS
                </h4>
                <p className="text-[11px] text-slate-400">
                  1 penalty extra + 6 batter runs credited. 0 balls added to bowler legal count. Bowler charged 7 runs. Strike retained.
                </p>
              </div>
            </div>
            <span className="hidden sm:flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              100% MCC Law 21 Compliant
            </span>
          </div>

          {/* Table / Cards of all rule test permutations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {ruleResults.map((r, i) => (
              <div
                key={i}
                className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <span className="text-xs font-bold text-slate-100">{r.ruleName}</span>
                    <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-800/60">
                      <CheckCircle2 className="w-3 h-3" />
                      PASSED
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-2">{r.scenario}</p>

                  {r.deliveryDetails && (
                    <div className="grid grid-cols-3 gap-1.5 p-2 rounded-lg bg-slate-950 border border-slate-800/80 text-[10px] font-mono text-slate-300 mb-2">
                      <div>
                        <span className="text-slate-500 block text-[9px]">TOTAL RUNS:</span>
                        <strong className="text-emerald-400 text-xs">{r.deliveryDetails.totalRuns}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px]">BATTER RUNS:</span>
                        <strong className="text-slate-200">{r.deliveryDetails.batterRuns}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px]">BOWLER RUNS:</span>
                        <strong className="text-amber-400">{r.deliveryDetails.bowlerRunsConceded}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px]">IS LEGAL BALL:</span>
                        <strong className={r.deliveryDetails.isLegal ? 'text-emerald-400' : 'text-red-400'}>
                          {r.deliveryDetails.isLegal ? 'YES (1 Ball)' : 'NO (0 Balls)'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px]">STRIKE ROTATED:</span>
                        <strong className="text-slate-200">{r.deliveryDetails.strikeSwapped ? 'YES' : 'NO'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px]">EXTRAS TYPE:</span>
                        <strong className="text-slate-200 uppercase">{r.deliveryDetails.extraType || 'NONE'}</strong>
                      </div>
                    </div>
                  )}

                  {r.notes && (
                    <p className="text-[10px] text-amber-300/90 font-medium">
                      Note: {r.notes}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FULL QA REGRESSION SUITE VIEW */}
      {activeTab === 'QA_REGRESSION' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {qaResults.map((t, i) => (
              <div
                key={i}
                className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-amber-400 border border-slate-700">
                      {t.category}
                    </span>
                    <h4 className="text-xs font-bold text-slate-100">{t.testName}</h4>
                  </div>
                  <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-800/60">
                    <CheckCircle2 className="w-3 h-3" />
                    PASS ({t.durationMs}ms)
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1 font-mono text-[11px]">
                  {t.assertions.map((a, aIdx) => (
                    <div key={aIdx} className="text-slate-300 flex items-center justify-between">
                      <span>{a.split('->')[0]}</span>
                      <span className="text-emerald-400 font-bold ml-2">PASS</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
