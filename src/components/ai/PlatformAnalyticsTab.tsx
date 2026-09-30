import React, { useState } from 'react';
import { AnalyticsDashboardData, AnalyticsQueryResult } from '../../types/aiAgentTypes';
import { aiAgentService } from '../../services/aiAgentService';
import {
  BarChart3,
  Users,
  Trophy,
  Activity,
  Search,
  Sparkles,
  TrendingUp,
  Award,
  AlertCircle,
  HelpCircle,
  Clock,
} from 'lucide-react';

export const PlatformAnalyticsTab: React.FC = () => {
  const [dashboard] = useState<AnalyticsDashboardData>(() => aiAgentService.getAnalyticsDashboard());
  const [nlQuery, setNlQuery] = useState('');
  const [queryResult, setQueryResult] = useState<AnalyticsQueryResult | null>(null);
  const [isQuerying, setIsQuerying] = useState(false);

  const sampleQueries = [
    'How many matches were scored this week?',
    'Which tournament has the most activity?',
    'Which feature has the most errors?',
    'How many active teams are registered?',
    "Show me this month's user growth",
  ];

  const handleRunQuery = (queryText: string) => {
    if (!queryText.trim()) return;
    setIsQuerying(true);
    setNlQuery(queryText);
    setTimeout(() => {
      const res = aiAgentService.queryAnalyticsNaturalLanguage(queryText);
      setQueryResult(res);
      setIsQuerying(false);
    }, 400);
  };

  return (
    <div className="space-y-6" id="platform-analytics-tab">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-400" />
            <h3 className="text-lg font-bold text-white tracking-tight">Platform Analytics &amp; Natural Language Query</h3>
            <span className="px-2 py-0.5 rounded text-xs font-mono bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              Aggregated Metrics
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Real-time telemetry on user adoption, scoring throughput, tournaments, leagues, and subsystem reliability.
          </p>
        </div>
      </div>

      {/* Natural Language Query Bar */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/30 p-5 rounded-xl space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            Ask Platform Analytics in Plain English
          </label>
          <span className="text-[11px] text-slate-400">Zero PII Leak Guard Active</span>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              id="input-analytics-nl-query"
              value={nlQuery}
              onChange={(e) => setNlQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleRunQuery(nlQuery)}
              placeholder="e.g. How many matches were scored this week?"
              className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-lg px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-sans"
            />
          </div>
          <button
            id="btn-run-analytics-query"
            onClick={() => handleRunQuery(nlQuery)}
            disabled={isQuerying || !nlQuery.trim()}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg transition-all shadow-md disabled:opacity-50 flex items-center gap-2"
          >
            <Search className="w-4 h-4" />
            {isQuerying ? 'Computing...' : 'Query'}
          </button>
        </div>

        {/* Quick Suggestion Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-xs text-slate-500 mr-1 flex items-center gap-1">
            <HelpCircle className="w-3 h-3" /> Quick queries:
          </span>
          {sampleQueries.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleRunQuery(q)}
              className="px-2.5 py-1 bg-slate-800/80 hover:bg-indigo-600/30 text-slate-300 hover:text-indigo-200 text-xs rounded-full border border-slate-700/80 hover:border-indigo-500/40 transition-all"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Query Result Card (if query executed) */}
      {queryResult && (
        <div className="bg-slate-900 border border-indigo-500/40 p-5 rounded-xl space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-mono text-indigo-400 uppercase tracking-wide">
              Result · Category: {queryResult.category}
            </span>
            <span className="text-xs text-slate-500">Query: &quot;{queryResult.query}&quot;</span>
          </div>
          <div className="text-base font-semibold text-white leading-relaxed">
            {queryResult.answer}
          </div>
          {queryResult.dataPoints && queryResult.dataPoints.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              {queryResult.dataPoints.map((dp, i) => (
                <div key={i} className="bg-slate-950/70 p-3 rounded-lg border border-slate-800 text-center">
                  <div className="text-[11px] text-slate-400">{dp.label}</div>
                  <div className="text-lg font-bold text-indigo-300 font-mono mt-0.5">{dp.value}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Top Level Metric Dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Total Registered Users</span>
            <Users className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-black text-white font-mono">
            {dashboard.userAnalytics.totalUsers}
          </div>
          <div className="text-[11px] text-emerald-400 font-medium mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> +{dashboard.userAnalytics.growthRatePercent}% MoM ({dashboard.userAnalytics.activeUsers} active)
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Matches Scored (Total)</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-white font-mono">
            {dashboard.matchAnalytics.totalMatches}
          </div>
          <div className="text-[11px] text-cyan-400 font-medium mt-1">
            {dashboard.matchAnalytics.scoringSessionsThisWeek} scored this week · {dashboard.matchAnalytics.liveMatches} live
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Active Tournaments</span>
            <Trophy className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-white font-mono">
            {dashboard.tournamentAnalytics.activeTournaments}
          </div>
          <div className="text-[11px] text-slate-400 font-medium mt-1 truncate">
            Top: {dashboard.tournamentAnalytics.mostActiveTournament}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>System Reliability SLA</span>
            <Award className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-3xl font-black text-white font-mono">
            {dashboard.systemAnalytics.uptimePercent}%
          </div>
          <div className="text-[11px] text-purple-400 font-medium mt-1">
            Error rate: {dashboard.systemAnalytics.errorRatePercent}%
          </div>
        </div>
      </div>

      {/* Role Distribution & Tournament Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
          <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Users className="w-4 h-4 text-cyan-400" />
            11-Role User Distribution
          </h4>
          <div className="space-y-2">
            {Object.entries(dashboard.userAnalytics.byRole).map(([role, count]) => (
              <div key={role} className="flex items-center justify-between text-xs p-2 bg-slate-950/60 rounded border border-slate-800/60">
                <span className="capitalize text-slate-300">{role.replace(/_/g, ' ')}</span>
                <span className="font-mono text-cyan-300 font-semibold">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
          <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            Tournament &amp; Match Throughput
          </h4>
          <div className="space-y-2 text-xs">
            <div className="p-3 bg-slate-950/60 rounded border border-slate-800/60 space-y-1">
              <div className="text-slate-400">Total Teams Registered:</div>
              <div className="text-xl font-bold text-white font-mono">
                {dashboard.tournamentAnalytics.teamsRegistered}
              </div>
            </div>
            <div className="p-3 bg-slate-950/60 rounded border border-slate-800/60 space-y-1">
              <div className="text-slate-400">Completed Fixtures:</div>
              <div className="text-xl font-bold text-white font-mono">
                {dashboard.matchAnalytics.completedMatches}
              </div>
            </div>
            <div className="p-3 bg-slate-950/60 rounded border border-slate-800/60 space-y-1">
              <div className="text-slate-400">Avg Points Table Recalculation Speed:</div>
              <div className="text-xl font-bold text-emerald-400 font-mono">
                &lt; 3.2ms
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
