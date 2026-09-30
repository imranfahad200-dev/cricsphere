import React, { useState } from 'react';
import {
  ScheduledResearchTask,
  ResearchCategory,
} from '../../types/aiAgentTypes';
import { aiCommandCenterService } from '../../services/aiCommandCenterService';
import {
  CalendarClock,
  Plus,
  Play,
  Pause,
  Clock,
  Search,
  CheckCircle2,
  Trash2,
  Sparkles,
  ArrowRight,
  Flame
} from 'lucide-react';

interface ScheduledResearchTabProps {
  adminName?: string;
  onRunNowSuccess?: () => void;
}

export const ScheduledResearchTab: React.FC<ScheduledResearchTabProps> = ({
  adminName = 'Super Admin',
  onRunNowSuccess,
}) => {
  const [tasks, setTasks] = useState<ScheduledResearchTask[]>(() =>
    aiCommandCenterService.getScheduledResearchTasks()
  );
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newTopic, setNewTopic] = useState('');
  const [newCategory, setNewCategory] = useState<ResearchCategory>('SCORING_SYSTEMS');
  const [newFrequency, setNewFrequency] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY'>('WEEKLY');
  const [notification, setNotification] = useState<string | null>(null);

  const refreshTasks = () => {
    setTasks(aiCommandCenterService.getScheduledResearchTasks());
  };

  const handleToggleTask = (id: string) => {
    aiCommandCenterService.toggleScheduledTask(id, adminName);
    refreshTasks();
  };

  const handleRunNow = (task: ScheduledResearchTask) => {
    try {
      aiCommandCenterService.executeResearch(task.topic, task.category, undefined, adminName);
      setNotification(`Successfully executed research for "${task.topic}" and saved to Library.`);
      refreshTasks();
      if (onRunNowSuccess) onRunNowSuccess();
    } catch (e: any) {
      alert(e.message || 'Failed to run task');
    }
  };

  const handleCreateTask = () => {
    if (!newTopic.trim()) return;
    aiCommandCenterService.addScheduledResearchTask(
      {
        topic: newTopic.trim(),
        category: newCategory,
        frequency: newFrequency,
        active: true,
      },
      adminName
    );
    setNewTopic('');
    setIsAddingNew(false);
    setNotification('New scheduled research cadence created.');
    refreshTasks();
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-400">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                Automated Research Cadences
                <span className="text-[10px] font-mono font-bold text-teal-400 px-2 py-0.5 rounded bg-teal-950 border border-teal-800">
                  {tasks.filter((t) => t.active ?? t.isActive).length} ACTIVE JOBS
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Configure scheduled autonomous investigations to keep CricSphere abreast of emerging cricket regulations and broadcast tech.
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsAddingNew(!isAddingNew)}
            className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center gap-1.5 shadow transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Research Schedule</span>
          </button>
        </div>

        {notification && (
          <div className="p-3 rounded-2xl bg-teal-950/80 border border-teal-800 text-teal-200 text-xs flex items-center gap-2 shadow">
            <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
            <span>{notification}</span>
          </div>
        )}

        {/* Add New Schedule Form */}
        {isAddingNew && (
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
            <h4 className="font-bold text-slate-100 uppercase">Create New Scheduled Job</h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-slate-300 font-semibold">Research Topic</label>
                <input
                  type="text"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  placeholder="e.g. ICC Playing Conditions Changes 2026..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 font-semibold">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ResearchCategory)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-teal-500"
                >
                  <option value="SCORING_SYSTEMS">Scoring Systems</option>
                  <option value="BROADCAST_SYSTEMS">Broadcast Systems</option>
                  <option value="TOURNAMENT_PLATFORMS">Tournament &amp; Pools</option>
                  <option value="MOBILE_UX">Mobile UX</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <span className="text-slate-400 font-semibold">Cadence:</span>
                {(['DAILY', 'WEEKLY', 'MONTHLY'] as const).map((freq) => (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => setNewFrequency(freq)}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[10px] transition ${
                      newFrequency === freq
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {freq}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsAddingNew(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateTask}
                  className="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow"
                >
                  Save Schedule
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-md transition hover:border-slate-700"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono font-bold uppercase text-teal-400 px-2 py-0.5 rounded bg-teal-950 border border-teal-800">
                  {task.frequency}
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  Category: {task.category}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    (task.active ?? task.isActive)
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                      : 'bg-slate-950 text-slate-500 border border-slate-800'
                  }`}
                >
                  {(task.active ?? task.isActive) ? 'RUNNING' : 'PAUSED'}
                </span>
              </div>
              <h4 className="font-bold text-slate-100 text-sm">{task.topic}</h4>
              <p className="text-slate-400 text-[11px]">
                Runs: {task.runCount} times • Next Scheduled Run: {task.nextRun ? new Date(task.nextRun).toLocaleDateString() : 'Weekly Cadence'}
              </p>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                onClick={() => handleToggleTask(task.id)}
                className={`p-2 rounded-xl border transition ${
                  (task.active ?? task.isActive)
                    ? 'bg-amber-950/60 border-amber-800 text-amber-300 hover:bg-amber-900/60'
                    : 'bg-emerald-950/60 border-emerald-800 text-emerald-300 hover:bg-emerald-900/60'
                }`}
                title={(task.active ?? task.isActive) ? 'Pause Schedule' : 'Resume Schedule'}
              >
                {(task.active ?? task.isActive) ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <button
                onClick={() => handleRunNow(task)}
                className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 font-semibold flex items-center gap-1 transition"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Run Now</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
