import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ShieldAlert,
  Network,
  Sparkles,
  Rocket,
  ScrollText,
  CheckSquare,
  Settings,
  X,
  PanelLeftClose,
  PanelLeft,
} from 'lucide-react';
import { cn } from './ui';
import { sound } from '../utils/sound';

export type ScreenId =
  | 'command-center'
  | 'risk-explorer'
  | 'dependency-map'
  | 'ai-investigator'
  | 'release-guardian'
  | 'decision-intel'
  | 'action-center'
  | 'settings';

interface NavItem {
  id: ScreenId;
  label: string;
  icon: React.ReactNode;
  hotkey: string;
}

const NAV_GROUPS: { heading: string; items: NavItem[] }[] = [
  {
    heading: 'Operate',
    items: [
      { id: 'command-center', label: 'Command Center', icon: <LayoutDashboard size={16} strokeWidth={1.7} />, hotkey: '1' },
      { id: 'risk-explorer', label: 'Risk Explorer', icon: <ShieldAlert size={16} strokeWidth={1.7} />, hotkey: '2' },
      { id: 'dependency-map', label: 'Dependency Map', icon: <Network size={16} strokeWidth={1.7} />, hotkey: '3' },
      { id: 'ai-investigator', label: 'AI Investigator', icon: <Sparkles size={16} strokeWidth={1.7} />, hotkey: '4' },
    ],
  },
  {
    heading: 'Govern',
    items: [
      { id: 'release-guardian', label: 'Release Guardian', icon: <Rocket size={16} strokeWidth={1.7} />, hotkey: '5' },
      { id: 'decision-intel', label: 'Decision Intel', icon: <ScrollText size={16} strokeWidth={1.7} />, hotkey: '6' },
      { id: 'action-center', label: 'Action Center', icon: <CheckSquare size={16} strokeWidth={1.7} />, hotkey: '7' },
      { id: 'settings', label: 'Settings', icon: <Settings size={16} strokeWidth={1.7} />, hotkey: '8' },
    ],
  },
];

interface SidebarProps {
  activeScreen: ScreenId;
  onSelectScreen: (id: ScreenId) => void;
  activeRiskCount?: number;
  blockerCount?: number;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeScreen,
  onSelectScreen,
  activeRiskCount = 0,
  blockerCount = 0,
  isMobileOpen = false,
  onCloseMobile,
  isCollapsed = false,
  onToggleCollapse,
}) => {
  // Handle Escape key to close mobile drawer
  useEffect(() => {
    if (!isMobileOpen || !onCloseMobile) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const handleItemClick = (id: ScreenId) => {
    sound.play('tab');
    onSelectScreen(id);
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  const renderNavContent = (collapsed: boolean) => (
    <div
      className={cn(
        'flex h-full shrink-0 flex-col bg-sentinel-900 border-r border-white/[0.06] transition-[width] duration-200 ease-in-out',
        collapsed ? 'w-[64px]' : 'w-[240px]'
      )}
    >
      {/* Brand Header */}
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-white/[0.06] px-3.5',
          collapsed ? 'justify-center' : 'justify-between'
        )}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.1] bg-white/[0.04]">
            <svg
              viewBox="0 0 24 24"
              className="h-[17px] w-[17px] text-cyan-400"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2.8 19.5 6v5.4c0 4.4-3 8.2-7.5 9.4-4.5-1.2-7.5-5-7.5-9.4V6L12 2.8Z" />
              <path d="m8.9 11.9 2.1 2.1 4.1-4.2" />
            </svg>
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-[11.5px] font-semibold tracking-[0.18em] text-slate-100">SENTINEL</p>
              <p className="text-[9px] font-medium uppercase tracking-[0.12em] text-slate-500">
                Risk intelligence
              </p>
            </div>
          )}
        </div>

        {/* Mobile close button */}
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation drawer"
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-white/[0.05] hover:text-white lg:hidden"
          >
            <X size={16} strokeWidth={1.8} />
          </button>
        )}

        {/* Desktop collapse toggle */}
        {onToggleCollapse && !onCloseMobile && !collapsed && (
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onToggleCollapse();
            }}
            title="Collapse sidebar ([)"
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-white/[0.05] hover:text-slate-300"
          >
            <PanelLeftClose size={15} strokeWidth={1.8} />
          </button>
        )}
      </div>

      {/* Workspace Context Badge */}
      <div className={cn('pb-1 pt-3', collapsed ? 'px-2 flex justify-center' : 'px-3')}>
        {collapsed ? (
          <div
            title="Atlas Platform Core · Release 2.8.0"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.06] bg-white/[0.02] font-mono text-[10px] text-cyan-400 font-bold"
          >
            2.8
          </div>
        ) : (
          <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
            <p className="text-[9px] font-medium uppercase tracking-[0.12em] text-slate-600">Workspace</p>
            <p className="mt-0.5 truncate text-[12px] font-medium text-slate-200">Atlas Platform Core</p>
            <div className="flex items-center justify-between text-[10.5px] text-slate-500">
              <span>Release 2.8.0</span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            </div>
          </div>
        )}
      </div>

      {/* Navigation Groups */}
      <nav className={cn('flex-1 space-y-4 overflow-y-auto py-3', collapsed ? 'px-2' : 'px-2')}>
        {NAV_GROUPS.map(group => (
          <div key={group.heading}>
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[9.5px] font-medium uppercase tracking-[0.12em] text-slate-600">
                {group.heading}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map(item => {
                const isActive = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleItemClick(item.id)}
                    title={`${item.label} (${item.hotkey})`}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'group relative flex h-8 w-full items-center rounded-md text-left transition-colors duration-150',
                      'focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40',
                      collapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5',
                      isActive
                        ? 'bg-white/[0.06] text-slate-100 font-semibold'
                        : 'text-slate-400 hover:bg-white/[0.03] hover:text-slate-200'
                    )}
                  >
                    <span
                      className={cn(
                        'shrink-0',
                        isActive ? 'text-cyan-400' : 'text-slate-500 group-hover:text-slate-400'
                      )}
                    >
                      {item.icon}
                    </span>

                    {!collapsed && (
                      <>
                        <span className="min-w-0 flex-1 truncate text-[12.5px]">{item.label}</span>
                        {item.id === 'risk-explorer' && activeRiskCount > 0 && (
                          <span
                            className={cn(
                              'rounded px-1.5 py-px text-[10px] font-semibold tabular-nums',
                              blockerCount > 0
                                ? 'bg-rose-400/10 text-rose-300'
                                : 'bg-white/[0.05] text-slate-400'
                            )}
                          >
                            {activeRiskCount}
                          </span>
                        )}
                        <kbd className="hidden font-mono text-[9px] text-slate-600 group-hover:inline">
                          {item.hotkey}
                        </kbd>
                      </>
                    )}

                    {collapsed && item.id === 'risk-explorer' && activeRiskCount > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white shadow">
                        {activeRiskCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className={cn('shrink-0 border-t border-white/[0.06] py-3', collapsed ? 'px-2' : 'px-4')}>
        {collapsed ? (
          <div className="flex flex-col items-center gap-2">
            {onToggleCollapse && (
              <button
                type="button"
                onClick={() => {
                  sound.play('click');
                  onToggleCollapse();
                }}
                title="Expand sidebar ([)"
                className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-white/[0.05] hover:text-slate-300"
              >
                <PanelLeft size={16} strokeWidth={1.8} />
              </button>
            )}
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" title="System Operational" />
          </div>
        ) : (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Operational
              </span>
              <span className="font-mono text-[10px] text-slate-600">v2.8.0</span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-600">
              <span>Shortcuts <kbd className="font-mono text-slate-500">?</kbd></span>
              <span>Toggle <kbd className="font-mono text-slate-500">[</kbd></span>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop permanent sidebar */}
      <aside className="hidden lg:flex h-full shrink-0 flex-col">
        {renderNavContent(isCollapsed)}
      </aside>

      {/* Mobile drawer overlay */}
      {isMobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
          className="fixed inset-0 z-50 flex lg:hidden"
        >
          {/* Backdrop with light dismiss */}
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />

          {/* Drawer sheet */}
          <div className="relative z-10 flex h-full shadow-2xl animate-fade-in">
            {renderNavContent(false)}
          </div>
        </div>
      )}
    </>
  );
};
