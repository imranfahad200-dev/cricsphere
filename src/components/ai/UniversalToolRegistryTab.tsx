import React, { useState } from 'react';
import {
  Wrench,
  Shield,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Play,
  Share2,
  Tv,
  Users,
  Trophy,
  Activity,
  Sliders,
  Terminal,
} from 'lucide-react';
import { universalToolRegistry } from '../../services/universalToolRegistry';
import { UniversalToolDefinition, ConfirmationPolicyMode } from '../../types/aiUniversalToolTypes';

export const UniversalToolRegistryTab: React.FC = () => {
  const [selectedModule, setSelectedModule] = useState<string>('ALL');
  const [confirmationMode, setConfirmationMode] = useState<ConfirmationPolicyMode>(() =>
    universalToolRegistry.getConfirmationMode()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [simulatedToolOutput, setSimulatedToolOutput] = useState<{
    toolId: string;
    output: any;
  } | null>(null);

  const allTools = universalToolRegistry.getAllTools();
  const modules = ['ALL', ...Array.from(new Set(allTools.map((t) => t.module)))];

  const filteredTools = allTools.filter((t) => {
    const matchesMod = selectedModule === 'ALL' || t.module === selectedModule;
    const matchesSearch =
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.toolId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesMod && matchesSearch;
  });

  const handleModeChange = (mode: ConfirmationPolicyMode) => {
    universalToolRegistry.setConfirmationMode(mode);
    setConfirmationMode(mode);
  };

  const handleSimulateExecution = async (tool: UniversalToolDefinition) => {
    try {
      const step = {
        stepId: `sim_${Date.now()}`,
        stepNumber: 1,
        toolId: tool.toolId,
        toolName: tool.name,
        description: `Console Test Execution of ${tool.name}`,
        resolvedArgs: {},
        riskLevel: tool.riskLevel,
        requiresConfirmation: false,
        status: 'PLANNED' as const,
      };
      const res = await universalToolRegistry.executeStep(step, { role: 'super_admin' });
      setSimulatedToolOutput({ toolId: tool.toolId, output: res });
    } catch (err: any) {
      setSimulatedToolOutput({
        toolId: tool.toolId,
        output: { error: err.message, success: false },
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Policy Controller */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-white">Universal Tool Registry & Execution Layer</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Authoritative registry of all command-controllable application tools with strict parameter schemas, risk levels, and permission gates.
          </p>
        </div>

        {/* Confirmation Policy Selector */}
        <div className="flex items-center gap-2 p-1.5 rounded-xl bg-slate-950 border border-slate-800">
          <span className="text-[11px] text-slate-400 font-semibold px-2">Confirmation Policy:</span>
          {(['STRICT', 'BALANCED', 'AUTONOMOUS'] as ConfirmationPolicyMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => handleModeChange(mode)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                confirmationMode === mode
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Module Filters & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto no-scrollbar pb-1">
          {modules.map((mod) => (
            <button
              key={mod}
              onClick={() => setSelectedModule(mod)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                selectedModule === mod
                  ? 'bg-slate-800 text-emerald-400 border border-emerald-500/50'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {mod}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search registered tools..."
          className="w-full sm:w-64 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
        />
      </div>

      {/* Tool Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTools.map((tool) => (
          <div
            key={tool.toolId}
            className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between hover:border-slate-700 transition space-y-3"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-emerald-400">
                  {tool.module}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                    tool.riskLevel === 'LOW'
                      ? 'bg-emerald-950/60 border-emerald-800 text-emerald-400'
                      : tool.riskLevel === 'MEDIUM'
                      ? 'bg-amber-950/60 border-amber-800 text-amber-400'
                      : 'bg-red-950/60 border-red-800 text-red-400'
                  }`}
                >
                  {tool.riskLevel} RISK
                </span>
              </div>

              <h3 className="text-sm font-bold text-white leading-snug">{tool.name}</h3>
              <p className="text-xs text-slate-400 mt-1 line-clamp-2">{tool.description}</p>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Operation:</span>
                <span className="font-mono text-slate-300 font-bold">{tool.readOrWrite}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Required Roles:</span>
                <span className="font-mono text-emerald-400 truncate max-w-[150px]">
                  {tool.requiredRole.join(', ')}
                </span>
              </div>

              <div className="pt-2 flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono text-slate-500">
                  ID: {tool.toolId}
                </span>
                <button
                  onClick={() => handleSimulateExecution(tool)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold flex items-center gap-1 transition"
                >
                  <Play className="w-3 h-3" />
                  <span>Test Run</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Output Console for Simulated Execution */}
      {simulatedToolOutput && (
        <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-900/60 space-y-2 font-mono text-xs">
          <div className="flex items-center justify-between text-slate-300 border-b border-slate-800 pb-2">
            <span className="font-bold flex items-center gap-2 text-emerald-400">
              <Terminal className="w-4 h-4" />
              <span>Tool Execution Verification Output ({simulatedToolOutput.toolId})</span>
            </span>
            <button
              onClick={() => setSimulatedToolOutput(null)}
              className="text-[10px] text-slate-400 hover:text-white"
            >
              Close
            </button>
          </div>
          <pre className="text-slate-300 p-3 rounded-xl bg-slate-900 border border-slate-800 overflow-x-auto whitespace-pre-wrap text-[11px]">
            {JSON.stringify(simulatedToolOutput.output, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
