// Part 2: Section 17 — Post-Deployment Learning Reports & Continuous Feedback Loop
import React, { useState } from 'react';
import { PostDeploymentReport } from '../../types/aiAgentTypes';
import { aiDevelopmentPipelineService } from '../../services/aiDevelopmentPipelineService';
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Search,
  BookOpen,
  ArrowRight,
  PlusCircle,
  Layers,
  GraduationCap,
} from 'lucide-react';

interface PostDeploymentTabProps {
  adminName?: string;
  onTriggerResearch?: (topic: string) => void;
  onGoToEvolution?: () => void;
}

export const PostDeploymentTab: React.FC<PostDeploymentTabProps> = ({
  adminName = 'Super Admin',
  onTriggerResearch,
  onGoToEvolution,
}) => {
  const [reports, setReports] = useState<PostDeploymentReport[]>(() =>
    aiDevelopmentPipelineService.getPostDeploymentReports()
  );
  const [selectedReportId, setSelectedReportId] = useState<string>(
    reports[0]?.id || ''
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const selected = reports.find((r) => r.id === selectedReportId) || reports[0];

  const handleSynthesizeLearning = (report: PostDeploymentReport) => {
    setFeedback(`Post-deployment insights for "${report.version}" synthesized into App Knowledge Base. New research item "${report.whatToResearchNext[0]}" queued.`);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-purple-950/30 to-slate-900 border border-purple-800/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px] font-mono font-bold uppercase tracking-wider">
              CONTINUOUS UPGRADE CYCLE
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold">
              FEEDBACK LOOP ACTIVE
            </span>
          </div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-purple-400" />
            Post-Deployment Learning Engine
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl mt-1">
            After every deployment, the AI analyzes real-world operation: what worked, what did not work, what should be improved, what was learned, and what to research next.
          </p>
        </div>

        {onGoToEvolution && (
          <button
            onClick={onGoToEvolution}
            className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-purple-950/40 transition"
          >
            <BookOpen className="w-4 h-4" />
            <span>AI Evolution History</span>
          </button>
        )}
      </div>

      {feedback && (
        <div className="p-4 rounded-xl bg-purple-950 border border-purple-500/40 text-xs text-purple-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            {feedback}
          </span>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-white">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Grid: Reports List & Detailed Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Reports List */}
        <div className="lg:col-span-1 space-y-3">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Deployment Learning Reports ({reports.length})
            </h3>

            <div className="space-y-2">
              {reports.map((rep) => (
                <div
                  key={rep.id}
                  onClick={() => setSelectedReportId(rep.id)}
                  className={`p-3.5 rounded-xl border text-left cursor-pointer transition ${
                    selectedReportId === rep.id
                      ? 'bg-purple-950/40 border-purple-500 shadow-md'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-bold text-purple-300">
                      {rep.version}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(rep.deployedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-200 line-clamp-1">
                    {rep.title}
                  </h4>
                  <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                    {rep.whatWasLearned}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Detailed 5-Point Post-Deployment Analysis */}
        <div className="lg:col-span-2 space-y-4">
          {selected ? (
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded bg-purple-950 border border-purple-800 text-[10px] font-mono text-purple-300 font-bold uppercase">
                      Release: {selected.version}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      Deployed by {selected.deployedBy}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white">{selected.title}</h3>
                </div>

                <button
                  onClick={() => handleSynthesizeLearning(selected)}
                  className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Synthesize into Knowledge Base
                </button>
              </div>

              {/* 1. What Worked */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="text-[11px] font-mono font-bold uppercase text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  1. What Worked
                </span>
                <ul className="space-y-1 text-xs text-slate-300">
                  {selected.whatWorked.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 2. What Did Not Work */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="text-[11px] font-mono font-bold uppercase text-amber-400 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  2. What Did Not Work / Frictional Points
                </span>
                <ul className="space-y-1 text-xs text-slate-300">
                  {selected.whatDidNotWork.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 3. What Should Be Improved */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="text-[11px] font-mono font-bold uppercase text-teal-400 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4" />
                  3. What Should Be Improved
                </span>
                <ul className="space-y-1 text-xs text-slate-300">
                  {selected.whatShouldBeImproved.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-400 mt-1.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 4. What Was Learned */}
              <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-700/40 space-y-1 text-xs">
                <span className="text-[11px] font-mono font-bold uppercase text-purple-300 flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4" />
                  4. What Was Learned
                </span>
                <p className="text-slate-200 leading-relaxed font-medium">
                  {selected.whatWasLearned}
                </p>
              </div>

              {/* 5. What to Research Next */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="text-[11px] font-mono font-bold uppercase text-indigo-400 flex items-center gap-1.5">
                  <Search className="w-4 h-4" />
                  5. What to Research Next (Feeds Directly into Research Library)
                </span>
                <div className="space-y-2">
                  {selected.whatToResearchNext.map((topic, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="text-slate-200">{topic}</span>
                      {onTriggerResearch && (
                        <button
                          onClick={() => onTriggerResearch(topic)}
                          className="px-2.5 py-1 rounded-md bg-indigo-600/80 hover:bg-indigo-600 text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
                        >
                          <Search className="w-3 h-3" />
                          <span>Queue Research</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500 bg-slate-900 rounded-2xl border border-slate-800">
              Select a report to view post-deployment insights.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
