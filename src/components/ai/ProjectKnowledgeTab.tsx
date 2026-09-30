import React, { useState } from 'react';
import { ProjectKnowledgeItem } from '../../types/aiAgentTypes';
import {
  BookOpen,
  Search,
  Layers,
  Cpu,
  Database,
  Lock,
  Radio,
  Globe,
  Users,
} from 'lucide-react';

interface ProjectKnowledgeTabProps {
  items: ProjectKnowledgeItem[];
}

export const ProjectKnowledgeTab: React.FC<ProjectKnowledgeTabProps> = ({ items }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(items[0]?.id || null);

  const categories = [
    'ALL',
    'ARCHITECTURE',
    'DATABASE',
    'CRICKET_RULES',
    'SCORING_ENGINE',
    'APIS',
    'ROLES',
    'SECURITY',
  ];

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      !searchTerm ||
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.summary.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.content.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCat = selectedCategory === 'ALL' || item.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'ARCHITECTURE':
        return <Layers className="w-4 h-4 text-emerald-400" />;
      case 'DATABASE':
        return <Database className="w-4 h-4 text-cyan-400" />;
      case 'CRICKET_RULES':
      case 'SCORING_ENGINE':
        return <Radio className="w-4 h-4 text-amber-400" />;
      case 'APIS':
        return <Globe className="w-4 h-4 text-blue-400" />;
      case 'ROLES':
        return <Users className="w-4 h-4 text-purple-400" />;
      case 'SECURITY':
        return <Lock className="w-4 h-4 text-red-400" />;
      default:
        return <BookOpen className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
              CricSphere AI Project Knowledge Base
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Standard operating procedures, scoring laws, API contracts, and security rules consulted by all agents.
          </p>
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search knowledge..."
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1 rounded-xl text-xs font-semibold transition ${
              selectedCategory === cat
                ? 'bg-emerald-600 text-white font-bold'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            {cat.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Knowledge Documents */}
      <div className="space-y-3">
        {filteredItems.map((item) => {
          const isExpanded = expandedId === item.id;

          return (
            <div
              key={item.id}
              className="bg-slate-900/90 rounded-2xl border border-slate-800 overflow-hidden hover:border-slate-700 transition"
            >
              <div
                onClick={() => setExpandedId(isExpanded ? null : item.id)}
                className="p-4 flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                    {getCategoryIcon(item.category)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.2 rounded bg-slate-800 text-slate-300">
                        {item.category}
                      </span>
                      <h4 className="text-xs font-bold text-slate-100">{item.title}</h4>
                      <span className="text-[10px] font-mono text-slate-400">v{item.version}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{item.summary}</p>
                  </div>
                </div>

                <span className="text-xs text-emerald-400 font-semibold px-2 py-1 rounded bg-slate-950 border border-slate-800">
                  {isExpanded ? 'Collapse' : 'Read Doc'}
                </span>
              </div>

              {isExpanded && (
                <div className="p-4 border-t border-slate-800 bg-slate-950/70 space-y-3">
                  <div className="prose prose-invert max-w-none text-xs text-slate-300 font-mono whitespace-pre-wrap leading-relaxed">
                    {item.content}
                  </div>
                  <div className="pt-2 text-[10px] text-slate-400 border-t border-slate-900 flex items-center justify-between">
                    <span>Document ID: {item.id}</span>
                    <span>Last Updated: {new Date(item.updatedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
