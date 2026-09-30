import React from 'react';
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Target,
  Sparkles,
  Radio,
  Trophy,
} from 'lucide-react';

export type NavTab = 'dashboard' | 'workspace' | 'players' | 'sessions' | 'plans' | 'ai_coach' | 'live_match' | 'tournaments' | 'boards';
export type MainTab = NavTab;

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  flawsCount?: number;
  unreadCount?: number;
  pendingTargetsCount?: number;
  todaySessionsCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onTabChange,
  flawsCount = 0,
  pendingTargetsCount = 0,
  todaySessionsCount = 0,
}) => {
  const tabs: { id: NavTab; label: string; icon: React.FC<{ className?: string }>; badge?: number; isLive?: boolean }[] = [
    {
      id: 'workspace',
      label: 'Workspace',
      icon: LayoutDashboard,
    },
    {
      id: 'live_match',
      label: 'Live Match',
      icon: Radio,
      isLive: true,
    },
    {
      id: 'tournaments',
      label: 'Tournaments',
      icon: Trophy,
    },
    {
      id: 'players',
      label: 'Players',
      icon: Users,
    },
    {
      id: 'sessions',
      label: 'Practice',
      icon: CalendarDays,
      badge: todaySessionsCount > 0 ? todaySessionsCount : undefined,
    },
    {
      id: 'ai_coach',
      label: 'AI Coach',
      icon: Sparkles,
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-lg border-t border-emerald-950 px-2 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-2xl transition-all duration-200 animate-in fade-in slide-in-from-bottom-2">
      <div className="max-w-lg mx-auto grid grid-cols-6 gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id || (tab.id === 'workspace' && activeTab === 'dashboard');

          return (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              onClick={() => onTabChange(tab.id)}
              className={`relative flex flex-col items-center justify-center py-1 rounded-xl transition-all ${
                isActive
                  ? 'text-emerald-400 font-bold bg-emerald-950/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110 text-emerald-400' : ''}`} />
                {tab.isLive && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-ping" />
                )}
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] bg-amber-500 text-slate-950 rounded-full text-[9px] font-black flex items-center justify-center px-1 ring-1 ring-slate-900">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className={`text-[10px] mt-0.5 tracking-tight truncate max-w-[64px] ${isActive ? 'font-bold text-emerald-300' : 'font-medium'}`}>
                {tab.label}
              </span>
              {isActive && (
                <div className="w-4 h-0.5 bg-emerald-400 rounded-full mt-0.5"></div>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
