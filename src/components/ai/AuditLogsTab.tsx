import React, { useState } from 'react';
import { AuditLogEntry, AgentPermissionLevel } from '../../types/aiAgentTypes';
import {
  FileText,
  Search,
  Download,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Clock,
} from 'lucide-react';

interface AuditLogsTabProps {
  logs: AuditLogEntry[];
}

export const AuditLogsTab: React.FC<AuditLogsTabProps> = ({ logs }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAgent, setSelectedAgent] = useState('ALL');
  const [selectedLevel, setSelectedLevel] = useState('ALL');

  const filteredLogs = logs.filter((log) => {
    const matchQuery =
      !searchTerm ||
      log.command.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.userOrAdmin.toLowerCase().includes(searchTerm.toLowerCase());

    const matchAgent = selectedAgent === 'ALL' || log.agentId === selectedAgent;
    const matchLevel = selectedLevel === 'ALL' || log.level === selectedLevel;

    return matchQuery && matchAgent && matchLevel;
  });

  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(logs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `cricsphere_ai_audit_logs_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const getLevelBadge = (level: AgentPermissionLevel) => {
    switch (level) {
      case 'LEVEL_1_AUTO':
        return 'bg-emerald-950/80 text-emerald-300 border-emerald-800/40';
      case 'LEVEL_2_ADMIN_APPROVAL':
        return 'bg-amber-950/80 text-amber-300 border-amber-800/40';
      case 'LEVEL_3_SUPER_ADMIN_ONLY':
        return 'bg-red-950/80 text-red-300 border-red-800/40';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Banner & Export */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
              Permanent AI Audit Log (Immutable Operational Records)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Complete trace of every AI command, agent action, test execution, approval gate, and deployment.
          </p>
        </div>

        <button
          onClick={handleExportJson}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs flex items-center gap-1.5 transition"
        >
          <Download className="w-3.5 h-3.5 text-emerald-400" />
          <span>Export Audit Log (JSON)</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-900/70 rounded-xl border border-slate-800 p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search commands, actions, or users..."
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400 text-[11px]">Agent:</span>
          <select
            value={selectedAgent}
            onChange={(e) => setSelectedAgent(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">All Agents</option>
            <option value="orchestrator">Master Orchestrator</option>
            <option value="cricket_rules">Cricket Rules Agent</option>
            <option value="bug_detection">Bug Detection Agent</option>
            <option value="development">Development Agent</option>
            <option value="database_integrity">Database Agent</option>
            <option value="security">Security Agent</option>
            <option value="qa_testing">QA Agent</option>
            <option value="performance">Performance Agent</option>
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400 text-[11px]">Level:</span>
          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">All Levels</option>
            <option value="LEVEL_1_AUTO">Level 1 (Auto)</option>
            <option value="LEVEL_2_ADMIN_APPROVAL">Level 2 (Admin Approval)</option>
            <option value="LEVEL_3_SUPER_ADMIN_ONLY">Level 3 (Super Admin)</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Time & Admin</th>
                <th className="py-3 px-3">Agent</th>
                <th className="py-3 px-4">Command & Action</th>
                <th className="py-3 px-3">Level</th>
                <th className="py-3 px-3">Tests</th>
                <th className="py-3 px-3">Approval</th>
                <th className="py-3 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                    No matching audit logs found.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono text-[11px] text-slate-300">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[130px]">
                        {log.userOrAdmin}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-mono text-[11px] text-emerald-400 font-medium">
                        {log.agentId}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-200 line-clamp-1 max-w-sm">
                        {log.command}
                      </div>
                      <div className="text-[11px] text-slate-400 line-clamp-1">
                        {log.action}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${getLevelBadge(log.level)}`}>
                        {log.level.replace('LEVEL_', 'L')}
                      </span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px]">
                      {log.testsExecuted === false ? (
                        <span className="text-slate-500 font-medium" title={log.testEvidence || 'No automated test process run'}>
                          None Run
                        </span>
                      ) : (
                        <>
                          <span className="text-emerald-400 font-bold">{log.testsPassed}P</span>
                          {log.testsFailed > 0 && <span className="text-red-400 font-bold ml-1">{log.testsFailed}F</span>}
                        </>
                      )}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="text-[10px] font-semibold text-slate-300">
                        {log.approvalStatus}
                      </span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                          log.deploymentStatus === 'DEPLOYED'
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : 'bg-amber-950 text-amber-400 border border-amber-800'
                        }`}
                      >
                        {log.deploymentStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
