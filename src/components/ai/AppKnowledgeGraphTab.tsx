import React, { useState } from 'react';
import {
  Network,
  Database,
  Layers,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Tv,
  Users,
  Trophy,
  Calendar,
  Zap,
  Activity,
  Award,
  Sparkles
} from 'lucide-react';
import { aiCommandCenterService } from '../../services/aiCommandCenterService';

export const AppKnowledgeGraphTab: React.FC = () => {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('node-scoring');
  const knowledgeVersion = aiCommandCenterService.getKnowledgeVersion();

  const nodes = [
    {
      id: 'node-board',
      name: 'Registered Cricket Board',
      category: 'GOVERNANCE',
      desc: 'Central authority. Manages constitution, panels, clubs, and official sanctioning.',
      icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
      dependencies: [],
      dependents: ['node-officials', 'node-teams', 'node-tournaments'],
      status: 'STABLE',
      recordsCount: 4,
    },
    {
      id: 'node-officials',
      name: 'Officials & Roles (RBAC)',
      category: 'GOVERNANCE',
      desc: 'Board Admins, Scrutiny Committees, Umpires, Referees, Scorers, Broadcast Directors.',
      icon: <Users className="w-4 h-4 text-blue-400" />,
      dependencies: ['node-board'],
      dependents: ['node-fixtures', 'node-broadcast'],
      status: 'SYNCED',
      recordsCount: 16,
    },
    {
      id: 'node-teams',
      name: 'Teams & Affiliated Clubs',
      category: 'COMPETITION',
      desc: 'Registered clubs and teams under board jurisdiction with rosters and verification.',
      icon: <Users className="w-4 h-4 text-purple-400" />,
      dependencies: ['node-board'],
      dependents: ['node-players', 'node-fixtures'],
      status: 'ACTIVE',
      recordsCount: 32,
    },
    {
      id: 'node-players',
      name: 'Player Database & Rosters',
      category: 'COMPETITION',
      desc: 'Verified players with CNIC/B-Form verification, bowling styles, and career statistics.',
      icon: <Users className="w-4 h-4 text-cyan-400" />,
      dependencies: ['node-teams'],
      dependents: ['node-scoring', 'node-statistics'],
      status: 'SYNCED',
      recordsCount: 480,
    },
    {
      id: 'node-tournaments',
      name: 'Tournaments & Leagues',
      category: 'COMPETITION',
      desc: 'Multi-stage tournaments, round-robin leagues, and pools configured under registered boards.',
      icon: <Trophy className="w-4 h-4 text-amber-400" />,
      dependencies: ['node-board'],
      dependents: ['node-fixtures', 'node-points-table'],
      status: 'ACTIVE',
      recordsCount: 8,
    },
    {
      id: 'node-fixtures',
      name: 'Fixtures & Schedule Engine',
      category: 'MATCH',
      desc: 'Ground assignments, match slots, toss records, umpire panels, and walkover detection.',
      icon: <Calendar className="w-4 h-4 text-pink-400" />,
      dependencies: ['node-tournaments', 'node-teams', 'node-officials'],
      dependents: ['node-scoring'],
      status: 'ACTIVE',
      recordsCount: 64,
    },
    {
      id: 'node-scoring',
      name: 'CricketMatchEngine (Live Scoring)',
      category: 'SCORING',
      desc: 'Ball-by-ball scoring, extras (WD, NB, B, LB), dismissal types, undo stack, strike rotation.',
      icon: <Zap className="w-4 h-4 text-amber-400" />,
      dependencies: ['node-fixtures', 'node-players'],
      dependents: ['node-statistics', 'node-points-table', 'node-broadcast'],
      status: 'ACTIVE',
      recordsCount: 12,
    },
    {
      id: 'node-statistics',
      name: 'Player & Team Statistics',
      category: 'SCORING',
      desc: 'Runs, strike rates, economy, five-wicket hauls, boundary percentages, and career milestones.',
      icon: <Activity className="w-4 h-4 text-indigo-400" />,
      dependencies: ['node-scoring'],
      dependents: ['node-points-table'],
      status: 'SYNCED',
      recordsCount: 1250,
    },
    {
      id: 'node-points-table',
      name: 'Points Tables & NRR Calculator',
      category: 'COMPETITION',
      desc: 'Net Run Rate calculation adhering to ICC conditions, walkover rules, and bonus points.',
      icon: <Award className="w-4 h-4 text-teal-400" />,
      dependencies: ['node-scoring', 'node-tournaments'],
      dependents: ['node-knockout'],
      status: 'ACTIVE',
      recordsCount: 8,
    },
    {
      id: 'node-knockout',
      name: 'Knockout & Qualification',
      category: 'COMPETITION',
      desc: 'Semi-final, Quarter-final, and Super Over progression determined by table standings.',
      icon: <Trophy className="w-4 h-4 text-amber-400" />,
      dependencies: ['node-points-table'],
      dependents: [],
      status: 'ACTIVE',
      recordsCount: 6,
    },
    {
      id: 'node-broadcast',
      name: 'Broadcast Graphics & Overlay',
      category: 'BROADCAST',
      desc: 'Low-latency scorebugs, lower-thirds, player profile cards, bowler wagons, and OBS feeds.',
      icon: <Tv className="w-4 h-4 text-rose-400" />,
      dependencies: ['node-scoring', 'node-officials'],
      dependents: ['node-sponsors'],
      status: 'ACTIVE',
      recordsCount: 27,
    },
    {
      id: 'node-sponsors',
      name: 'Sponsor Branding & Banners',
      category: 'BROADCAST',
      desc: 'Automated sponsor overlays triggered during wickets, boundaries, milestones, and breaks.',
      icon: <Sparkles className="w-4 h-4 text-amber-400" />,
      dependencies: ['node-broadcast'],
      dependents: [],
      status: 'ACTIVE',
      recordsCount: 14,
    },
    {
      id: 'node-ai',
      name: 'CricSphere AI Command Center',
      category: 'INTELLIGENCE',
      desc: 'Master AI orchestrator supervising RBAC, scoring accuracy, research library, and health.',
      icon: <Sparkles className="w-4 h-4 text-emerald-400" />,
      dependencies: ['node-board', 'node-scoring', 'node-broadcast'],
      dependents: [],
      status: 'ACTIVE',
      recordsCount: 1,
    },
  ];

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || nodes[6];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
              <Network className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                CricSphere System Knowledge Graph
                <span className="text-[10px] font-mono font-bold text-indigo-400 px-2 py-0.5 rounded bg-indigo-950 border border-indigo-800">
                  {knowledgeVersion}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                End-to-end topological mapping of governance, competitions, live scoring, broadcast feeds, and intelligence.
              </p>
            </div>
          </div>
        </div>

        {/* Graph Pipeline Visualizer */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar text-xs">
          {nodes.map((node) => {
            const isSelected = selectedNodeId === node.id;
            return (
              <button
                key={node.id}
                onClick={() => setSelectedNodeId(node.id)}
                className={`p-3 rounded-2xl border text-left shrink-0 transition flex flex-col justify-between gap-2 min-w-[150px] ${
                  isSelected
                    ? 'bg-indigo-950/70 border-indigo-500 shadow-lg'
                    : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  {node.icon}
                  <span className="text-[9px] font-mono font-bold text-slate-400 px-1.5 py-0.2 rounded bg-slate-900">
                    {node.category}
                  </span>
                </div>
                <div>
                  <strong className="text-xs text-slate-200 block truncate">{node.name}</strong>
                  <span className="text-[10px] text-emerald-400 block font-semibold">{node.recordsCount} entities</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Node Details Card */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              {selectedNode.icon}
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase text-indigo-400 block">
                {selectedNode.category} SUBSYSTEM
              </span>
              <h3 className="text-sm font-bold text-slate-100">{selectedNode.name}</h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-emerald-400 px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800">
              STATUS: {selectedNode.status}
            </span>
          </div>
        </div>

        <p className="text-slate-300 leading-relaxed bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
          {selectedNode.desc}
        </p>

        {/* Upstream & Downstream Dependencies */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <span className="text-[10px] font-bold text-cyan-400 uppercase block">
              Upstream Dependencies (Incoming Data):
            </span>
            {selectedNode.dependencies.length === 0 ? (
              <p className="text-slate-500 text-[11px]">Root entity — no upstream dependencies.</p>
            ) : (
              <div className="space-y-1">
                {selectedNode.dependencies.map((depId) => {
                  const target = nodes.find((n) => n.id === depId);
                  return (
                    <div
                      key={depId}
                      onClick={() => setSelectedNodeId(depId)}
                      className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-indigo-500 cursor-pointer text-slate-300 flex items-center justify-between text-[11px]"
                    >
                      <span>{target?.name || depId}</span>
                      <ArrowRight className="w-3 h-3 text-cyan-400" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <span className="text-[10px] font-bold text-purple-400 uppercase block">
              Downstream Dependents (Outgoing Consumer Subsystems):
            </span>
            {selectedNode.dependents.length === 0 ? (
              <p className="text-slate-500 text-[11px]">Terminal consumer — no downstream dependents.</p>
            ) : (
              <div className="space-y-1">
                {selectedNode.dependents.map((depId) => {
                  const target = nodes.find((n) => n.id === depId);
                  return (
                    <div
                      key={depId}
                      onClick={() => setSelectedNodeId(depId)}
                      className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-purple-500 cursor-pointer text-slate-300 flex items-center justify-between text-[11px]"
                    >
                      <span>{target?.name || depId}</span>
                      <ArrowRight className="w-3 h-3 text-purple-400" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
