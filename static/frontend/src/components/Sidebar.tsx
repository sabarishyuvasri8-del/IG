import React from 'react';
import {
  LayoutDashboard,
  AlertOctagon,
  Network,
  Bot,
  ShieldAlert,
  BookOpen,
  CheckSquare,
  Settings,
  HelpCircle
} from 'lucide-react';

export type ScreenId =
  | 'command-center'
  | 'risk-explorer'
  | 'dependency-map'
  | 'ai-investigator'
  | 'release-guardian'
  | 'decision-intel'
  | 'action-center'
  | 'settings';

interface SidebarProps {
  activeScreen: ScreenId;
  onSelectScreen: (screen: ScreenId) => void;
  activeRiskCount?: number;
  blockerCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeScreen,
  onSelectScreen,
  activeRiskCount = 5,
  blockerCount = 4
}) => {
  const navItems = [
    {
      id: 'command-center' as ScreenId,
      label: 'Command Center',
      icon: LayoutDashboard,
      hotkey: '1',
      badge: null
    },
    {
      id: 'risk-explorer' as ScreenId,
      label: 'Risk Explorer',
      icon: AlertOctagon,
      hotkey: '2',
      badge: activeRiskCount > 0 ? activeRiskCount : null,
      badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/40'
    },
    {
      id: 'dependency-map' as ScreenId,
      label: 'Dependency Map',
      icon: Network,
      hotkey: '3',
      badge: null
    },
    {
      id: 'ai-investigator' as ScreenId,
      label: 'AI Investigator',
      icon: Bot,
      hotkey: '4',
      badge: 'Rovo'
    },
    {
      id: 'release-guardian' as ScreenId,
      label: 'Release Guardian',
      icon: ShieldAlert,
      hotkey: '5',
      badge: blockerCount > 0 ? `${blockerCount} Blockers` : null,
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40'
    },
    {
      id: 'decision-intel' as ScreenId,
      label: 'Decision Intel (ADR)',
      icon: BookOpen,
      hotkey: '6',
      badge: null
    },
    {
      id: 'action-center' as ScreenId,
      label: 'Action Center',
      icon: CheckSquare,
      hotkey: '7',
      badge: null
    },
    {
      id: 'settings' as ScreenId,
      label: 'Integration Settings',
      icon: Settings,
      hotkey: '8',
      badge: null
    }
  ];

  return (
    <aside className="w-64 bg-sentinel-950 border-r border-slate-800/80 flex flex-col justify-between p-3 select-none">
      <div className="space-y-1">
        <div className="px-3 py-2 text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500">
          Navigation Modules
        </div>

        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = activeScreen === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onSelectScreen(item.id)}
              className={`w-full h-10 flex items-center justify-between px-3 rounded-lg text-xs font-medium transition-all group ${
                isActive
                  ? 'bg-slate-900 text-cyan-300 border border-cyan-500/30 shadow-md shadow-cyan-950/50'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                {item.badge && (
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${
                      item.badgeColor || 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                <kbd className="hidden lg:inline-flex items-center justify-center w-4 h-4 rounded bg-slate-950/80 border border-slate-800 text-[10px] font-mono text-slate-500">
                  {item.hotkey}
                </kbd>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer Info Card */}
      <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
          <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
          <span>Core Paradigm</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed font-mono">
          Context → Intelligence → Evidence → Decision → Action
        </p>
      </div>
    </aside>
  );
};
