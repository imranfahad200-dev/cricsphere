// Part 2: Product Maturity Engine, Self-Improving Design & Architecture, and Cricket Rules Intelligence
import React, { useState } from 'react';
import {
  ProductMaturityArea,
  ProductMaturityReport,
  DesignSystemFinding,
  ArchitectureFinding,
  CricketRulesValidationReport,
} from '../../types/aiAgentTypes';
import { aiDevelopmentPipelineService } from '../../services/aiDevelopmentPipelineService';
import {
  Layers,
  Sparkles,
  Search,
  CheckCircle2,
  AlertTriangle,
  Compass,
  Layout,
  Cpu,
  ShieldCheck,
  TrendingUp,
  FileText,
  Activity,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

interface ProductMaturityTabProps {
  adminName?: string;
  onAdvanceToDevelopment?: (area: ProductMaturityArea) => void;
}

export const ProductMaturityTab: React.FC<ProductMaturityTabProps> = ({
  adminName = 'Super Admin',
  onAdvanceToDevelopment,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<
    'AREAS' | 'DESIGN_SYSTEM' | 'ARCHITECTURE' | 'DEPENDENCY_ANALYZER' | 'CRICKET_RULES'
  >('AREAS');

  const [maturityReports, setMaturityReports] = useState<ProductMaturityReport[]>(() =>
    aiDevelopmentPipelineService.getProductMaturityReports()
  );
  const [selectedReportId, setSelectedReportId] = useState<string>(
    maturityReports[0]?.id || ''
  );

  const [designFindings, setDesignFindings] = useState<DesignSystemFinding[]>(() =>
    aiDevelopmentPipelineService.getDesignSystemFindings()
  );
  const [archFindings, setArchFindings] = useState<ArchitectureFinding[]>(() =>
    aiDevelopmentPipelineService.getArchitectureFindings()
  );
  const [cricketRulesReports, setCricketRulesReports] = useState<CricketRulesValidationReport[]>(() =>
    aiDevelopmentPipelineService.runCricketRulesValidation()
  );

  // Dependency Analyzer state
  const [analyzerInput, setAnalyzerInput] = useState('CricketMatchEngine');
  const [dependencyResult, setDependencyResult] = useState(() =>
    aiDevelopmentPipelineService.analyzeDependenciesForModule('CricketMatchEngine')
  );

  const selectedReport = maturityReports.find((r) => r.id === selectedReportId) || maturityReports[0];

  const handleRunDependencyAnalysis = (modName: string) => {
    setAnalyzerInput(modName);
    const res = aiDevelopmentPipelineService.analyzeDependenciesForModule(modName);
    setDependencyResult(res);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-teal-950/30 to-slate-900 border border-teal-800/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 text-[10px] font-mono font-bold uppercase tracking-wider">
              EVIDENCE-BASED PRODUCT MATURITY ENGINE
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold">
              25 AREAS AUDITED
            </span>
          </div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-teal-400" />
            Product Maturity, Design & Architecture Engine
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl mt-1">
            Replaces arbitrary scores with deep evidence-based audits. Discovers gaps, compares against approved research, and designs backward-compatible improvements across all 25 application areas.
          </p>
        </div>

        {/* Sub-Tab Navigation */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
          {[
            { id: 'AREAS', label: '25 Areas Audit' },
            { id: 'DESIGN_SYSTEM', label: 'Design System' },
            { id: 'ARCHITECTURE', label: 'Architecture & Tech Debt' },
            { id: 'DEPENDENCY_ANALYZER', label: 'Dependency Analyzer' },
            { id: 'CRICKET_RULES', label: 'Cricket Laws Matrix' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeSubTab === tab.id
                  ? 'bg-teal-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* SUB-TAB 1: 25 AREAS AUDIT */}
      {activeSubTab === 'AREAS' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Areas List */}
          <div className="lg:col-span-1 space-y-3">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center justify-between">
                <span>Audited Application Areas ({maturityReports.length})</span>
                <span className="text-[10px] text-teal-400 font-mono">Evidence-Based</span>
              </h3>

              <div className="space-y-2 max-h-[550px] overflow-y-auto pr-1">
                {maturityReports.map((rep) => (
                  <div
                    key={rep.id}
                    onClick={() => setSelectedReportId(rep.id)}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition ${
                      selectedReportId === rep.id
                        ? 'bg-teal-950/40 border-teal-500 shadow-md'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[10px] font-bold text-teal-400">
                        {rep.area}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold ${
                          rep.status === 'VERIFIED'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : rep.status === 'IN_STAGING'
                            ? 'bg-indigo-500/20 text-indigo-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {rep.status}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-200 line-clamp-1">
                      {rep.areaLabel}
                    </h4>
                    <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">
                      {rep.problem}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Detailed 8-Point Evidence Report */}
          <div className="lg:col-span-2 space-y-4">
            {selectedReport ? (
              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
                  <div>
                    <span className="px-2.5 py-0.5 rounded bg-teal-950 border border-teal-800 text-[10px] font-mono text-teal-300 font-bold uppercase">
                      Area: {selectedReport.area}
                    </span>
                    <h3 className="text-lg font-bold text-white mt-1">
                      {selectedReport.areaLabel}
                    </h3>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-lg text-xs font-bold font-mono ${
                      selectedReport.status === 'VERIFIED'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    STATUS: {selectedReport.status}
                  </span>
                </div>

                {/* 1. CURRENT STATE */}
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-850 space-y-1">
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-400">
                    1. Current State
                  </span>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {selectedReport.currentState}
                  </p>
                </div>

                {/* 2. PROBLEM & 3. EVIDENCE */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-slate-950 border border-amber-900/40 space-y-1">
                    <span className="text-[10px] font-mono font-bold uppercase text-amber-400">
                      2. Identified Problem
                    </span>
                    <p className="text-slate-300 leading-relaxed">
                      {selectedReport.problem}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-850 space-y-1">
                    <span className="text-[10px] font-mono font-bold uppercase text-teal-400">
                      3. Concrete Evidence
                    </span>
                    <p className="text-slate-300 leading-relaxed">
                      {selectedReport.evidence}
                    </p>
                  </div>
                </div>

                {/* 4. RESEARCH */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                  <span className="text-[10px] font-mono font-bold uppercase text-indigo-400 block mb-1">
                    4. Supporting Research Study
                  </span>
                  <p className="text-slate-300">{selectedReport.research}</p>
                </div>

                {/* 5. PROPOSED IMPROVEMENT */}
                <div className="p-4 rounded-xl bg-teal-950/20 border border-teal-600/40 text-xs space-y-1">
                  <span className="text-[10px] font-mono font-bold uppercase text-teal-300">
                    5. Proposed Improvement
                  </span>
                  <p className="text-slate-200 font-medium leading-relaxed">
                    {selectedReport.proposedImprovement}
                  </p>
                </div>

                {/* 6. IMPACT & 7. RISK */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="font-bold text-emerald-400 block mb-0.5">6. Expected Impact:</span>
                    <span className="text-slate-300">{selectedReport.impact}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="font-bold text-amber-400 block mb-0.5">7. Risk Assessment:</span>
                    <span className="text-slate-300">{selectedReport.risk}</span>
                  </div>
                </div>

                {/* 8. IMPLEMENTATION PLAN */}
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-400">
                    8. Implementation Pathway
                  </span>
                  <p className="text-slate-300 leading-relaxed font-mono text-[11px]">
                    {selectedReport.implementationPlan}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-12 text-center text-slate-500 bg-slate-900 rounded-2xl border border-slate-800">
                Select an area to view the full evidence-based report.
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: SELF-IMPROVING DESIGN SYSTEM */}
      {activeSubTab === 'DESIGN_SYSTEM' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <h3 className="text-base font-bold text-white flex items-center gap-2 mb-1">
              <Layout className="w-5 h-5 text-teal-400" />
              Self-Improving Design System Findings
            </h3>
            <p className="text-xs text-slate-400">
              The UI/UX Agent continuously audits navigation, mobile layout, scoring ergonomics, 16:9 TV safe zones, and WCAG AA contrast. All proposals require App Admin review in Staging before adoption.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {designFindings.map((finding) => (
              <div
                key={finding.id}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-teal-300">
                      {finding.id}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                      {finding.status}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white">{finding.topic}</h4>
                  <div className="text-[11px] font-semibold text-teal-400">
                    Category: {finding.category}
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-850 text-xs space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-mono block">Current Pattern</span>
                    <p className="text-slate-300">{finding.currentPattern}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-teal-950/20 border border-teal-700/40 text-xs space-y-1">
                    <span className="text-[10px] text-teal-300 uppercase font-mono block font-bold">Recommended Improvement</span>
                    <p className="text-slate-200">{finding.recommendedImprovement}</p>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-850 text-[11px] text-slate-400">
                    <strong className="text-slate-300">Evidence:</strong> {finding.evidence}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 text-[10px] text-slate-400 font-mono truncate">
                  Ref: {finding.approvedLearningReference}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: SELF-IMPROVING ARCHITECTURE */}
      {activeSubTab === 'ARCHITECTURE' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <h3 className="text-base font-bold text-white flex items-center gap-2 mb-1">
              <Cpu className="w-5 h-5 text-indigo-400" />
              Self-Improving Architecture & Technical Debt Evaluator
            </h3>
            <p className="text-xs text-slate-400">
              The Architect Agent detects weak APIs, duplicate systems, scalability bottlenecks, and modularization opportunities. Changes are drafted with safe, non-destructive migration pathways.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {archFindings.map((finding) => (
              <div
                key={finding.id}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-indigo-300">
                      {finding.id}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                        finding.risk === 'LOW'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      Risk: {finding.risk}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white">{finding.title}</h4>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-950 border border-indigo-800 text-indigo-300 font-mono uppercase inline-block">
                    {finding.category}
                  </span>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {finding.description}
                  </p>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase font-mono block">
                      Safe Migration Strategy:
                    </span>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      {finding.safeMigrationStrategy}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>Status: {finding.status}</span>
                  <span>{finding.researchReference}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: DEPENDENCY ANALYZER */}
      {activeSubTab === 'DEPENDENCY_ANALYZER' && (
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Compass className="w-5 h-5 text-teal-400" />
              Automatic Cross-Module Dependency Analyzer
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Before modifying any code, the AI maps upstream dependencies, downstream impacts, and critical cricket rulebook risks to eliminate regression.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400">Preset Modules:</span>
            {['CricketMatchEngine', 'Tournament & League Manager', 'Broadcast & Overlays', 'Player Stats & NRR'].map(
              (mod) => (
                <button
                  key={mod}
                  onClick={() => handleRunDependencyAnalysis(mod)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    analyzerInput === mod
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800'
                  }`}
                >
                  {mod}
                </button>
              )
            )}
          </div>

          {dependencyResult && (
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <span className="text-sm font-bold text-white">
                  Target: {dependencyResult.targetModule}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-bold ${
                    dependencyResult.criticalRulesRisk === 'HIGH'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  Critical Rules Risk: {dependencyResult.criticalRulesRisk}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-400">
                    Upstream Dependencies (Incoming Inputs)
                  </span>
                  <ul className="space-y-1 text-slate-300">
                    {dependencyResult.upstreamDependencies.map((dep, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                        {dep}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-mono font-bold uppercase text-indigo-400">
                    Downstream Subsystems (Impact Chain)
                  </span>
                  <ul className="space-y-1 text-slate-300">
                    {dependencyResult.downstreamImpacts.map((imp, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <ArrowRight className="w-3 h-3 text-indigo-400 shrink-0" />
                        {imp}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300">
                <strong className="text-teal-400">Rulebook Audit Note:</strong> {dependencyResult.notes}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 5: CRICKET LAWS MATRIX */}
      {activeSubTab === 'CRICKET_RULES' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <h3 className="text-base font-bold text-white flex items-center gap-2 mb-1">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              MCC Laws & ICC Tournament Playing Conditions Matrix
            </h3>
            <p className="text-xs text-slate-400">
              The Cricket Rules Agent validates all scoring logic, boundary extras, NRR calculations, and bowler limits against official MCC & ICC rulebooks.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {cricketRulesReports.map((report) => (
              <div
                key={report.id}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-emerald-400">
                    {report.ruleCategory}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                    {report.validationResult}
                  </span>
                </div>

                <div className="text-xs font-semibold text-slate-300">
                  {report.lawReference}
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-850 text-xs">
                  <span className="text-[10px] text-slate-400 font-mono uppercase block mb-0.5">
                    Test Scenario:
                  </span>
                  <p className="text-slate-200">{report.testScenario}</p>
                </div>

                <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-800/40 text-xs">
                  <span className="text-[10px] text-emerald-400 font-mono uppercase block mb-0.5 font-bold">
                    Rulebook Resolution & Accounting:
                  </span>
                  <p className="text-slate-300">{report.notes}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
