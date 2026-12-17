import React, { useEffect } from 'react';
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
  PanelLeft,
  MoreHorizontal,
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
  shortLabel: string;
  icon: React.ReactNode;
  hotkey: string;
}

const NAV_GROUPS: { heading: string; items: NavItem[] }[] = [
  {
    heading: 'Operate',
    items: [
      { id: 'command-center', label: 'Command Center', shortLabel: 'Overview', icon: <LayoutDashboard size={17} strokeWidth={1.75} />, hotkey: '1' },
      { id: 'risk-explorer', label: 'Risk Explorer', shortLabel: 'Risks', icon: <ShieldAlert size={17} strokeWidth={1.75} />, hotkey: '2' },
      { id: 'dependency-map', label: 'Dependency Map', shortLabel: 'Map', icon: <Network size={17} strokeWidth={1.75} />, hotkey: '3' },
      { id: 'ai-investigator', label: 'AI Investigator', shortLabel: 'Ask AI', icon: <Sparkles size={17} strokeWidth={1.75} />, hotkey: '4' },
    ],
  },
  {
    heading: 'Govern',
    items: [
      { id: 'release-guardian', label: 'Release Guardian', shortLabel: 'Gate', icon: <Rocket size={17} strokeWidth={1.75} />, hotkey: '5' },
      { id: 'decision-intel', label: 'Decision Intel', shortLabel: 'ADRs', icon: <ScrollText size={17} strokeWidth={1.75} />, hotkey: '6' },
      { id: 'action-center', label: 'Action Center', shortLabel: 'Actions', icon: <CheckSquare size={17} strokeWidth={1.75} />, hotkey: '7' },
      { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: <Settings size={17} strokeWidth={1.75} />, hotkey: '8' },
    ],
  },
];

const MOBILE_PRIMARY_TABS: NavItem[] = [
  NAV_GROUPS[0].items[0], // Overview
  NAV_GROUPS[0].items[1], // Risks
  NAV_GROUPS[0].items[2], // Map
  NAV_GROUPS[1].items[0], // Gate
];

interface SidebarProps {
  activeScreen: ScreenId;
  onSelectScreen: (id: ScreenId) => void;
  activeRiskCount?: number;
  blockerCount?: number;
  isMobileOpen?: boolean;
  onOpenMobile?: () => void;
  onCloseMobile?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onOpenLanding?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeScreen,
  onSelectScreen,
  activeRiskCount = 0,
  blockerCount = 0,
  isMobileOpen = false,
  onOpenMobile,
  onCloseMobile,
  isCollapsed = false,
  onToggleCollapse,
  onOpenLanding,
}) => {
  useEffect(() => {
    if (!isMobileOpen || !onCloseMobile) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const handleItemClick = (id: ScreenId) => {
    sound.play('tab');
    onSelectScreen(id);
    if (onCloseMobile) onCloseMobile();
  };

  const renderNavContent = (collapsed: boolean, isSheet = false) => (
    <div
      className={cn(
        'apple-glass-bar flex h-full shrink-0 flex-col border-r border-apple-separator transition-[width] duration-200 ease-apple',
        collapsed ? 'w-[68px]' : 'w-[252px]',
        isSheet && 'rounded-r-[24px] shadow-apple-sheet'
      )}
    >
      {/* Brand Header */}
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-apple-separator px-4',
          collapsed ? 'justify-center' : 'justify-between'
        )}
      >
        <button
          type="button"
          onClick={() => {
            sound.play('click');
            onOpenLanding?.();
          }}
          title="Back to SENTINEL Landing Page"
          className="flex items-center gap-2.5 text-left rounded-[10px] hover:opacity-80 transition-opacity"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-apple-accentFill text-white shadow-sm">
            <svg
              viewBox="0 0 24 24"
              className="h-[17px] w-[17px]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 2.8 19.5 6v5.4c0 4.4-3 8.2-7.5 9.4-4.5-1.2-7.5-5-7.5-9.4V6L12 2.8Z" />
              <path d="m8.9 11.9 2.1 2.1 4.1-4.2" />
            </svg>
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-[13px] font-bold tracking-[-0.01em] text-apple-label">SENTINEL</p>
              <p className="text-[11px] font-medium text-apple-label2">Risk Intelligence</p>
            </div>
          )}
        </button>

        {isSheet && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-apple-fill2 text-apple-label2 hover:text-apple-label"
          >
            <X size={16} strokeWidth={2} />
          </button>
        )}
      </div>

      {/* Workspace Context */}
      <div className={cn('pt-3.5 pb-1', collapsed ? 'px-2 flex justify-center' : 'px-3.5')}>
        {collapsed ? (
          <div
            title="Atlas Platform Core · Release 2.8.0"
            className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-apple-fill2 font-mono text-[11px] font-bold text-apple-accentText"
          >
            2.8
          </div>
        ) : (
          <div className="rounded-[14px] bg-apple-fill2 px-3.5 py-2.5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.04em] text-apple-label2">
              Workspace
            </p>
            <p className="mt-0.5 truncate text-[13.5px] font-semibold text-apple-label">
              Atlas Platform Core
            </p>
            <div className="mt-0.5 flex items-center justify-between text-[11.5px] text-apple-label2">
              <span>Release 2.8.0</span>
              <span className="inline-flex items-center gap-1 text-apple-greenText font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-apple-green" aria-hidden="true" />
                Active
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Primary" className="flex-1 space-y-5 overflow-y-auto px-2.5 py-3">
        {NAV_GROUPS.map(group => (
          <div key={group.heading}>
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-apple-label2">
                {group.heading}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map(item => {
                const isActive = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleItemClick(item.id)}
                    title={`${item.label} (${item.hotkey})`}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'group relative flex min-h-[38px] w-full items-center rounded-[10px] text-left transition-colors duration-150 ease-apple',
                      collapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5',
                      isActive
                        ? 'bg-apple-fill2 text-apple-accentText font-semibold'
                        : 'text-apple-label hover:bg-apple-fill2/60'
                    )}
                  >
                    <span
                      className={cn(
                        'shrink-0 transition-colors',
                        isActive ? 'text-apple-accentText' : 'text-apple-label2 group-hover:text-apple-label'
                      )}
                    >
                      {item.icon}
                    </span>

                    {!collapsed && (
                      <>
                        <span className="min-w-0 flex-1 truncate text-[13.5px]">{item.label}</span>
                        {item.id === 'risk-explorer' && activeRiskCount > 0 && (
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                              blockerCount > 0
                                ? 'bg-[#ff3b30]/14 text-apple-redText'
                                : 'bg-apple-fill2 text-apple-label2'
                            )}
                          >
                            {activeRiskCount}
                          </span>
                        )}
                      </>
                    )}

                    {collapsed && item.id === 'risk-explorer' && activeRiskCount > 0 && (
                      <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-apple-red text-[9.5px] font-bold text-white">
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
      <div className={cn('shrink-0 border-t border-apple-separator py-3', collapsed ? 'px-2' : 'px-4')}>
        {collapsed ? (
          <div className="flex flex-col items-center gap-2">
            {onToggleCollapse && (
              <button
                type="button"
                onClick={() => {
                  sound.play('click');
                  onToggleCollapse();
                }}
                aria-label="Expand sidebar"
                title="Expand sidebar ([)"
                className="flex h-8 w-8 items-center justify-center rounded-[8px] text-apple-label2 hover:bg-apple-fill2 hover:text-apple-label"
              >
                <PanelLeft size={16} strokeWidth={1.8} />
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between text-[11.5px] text-apple-label2">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-apple-green" aria-hidden="true" />
              Operational
            </span>
            <span className="font-mono text-[11px]">v2.8.0</span>
          </div>
        )}
      </div>
    </div>
  );

  const isPrimaryTabActive = MOBILE_PRIMARY_TABS.some(t => t.id === activeScreen);

  return (
    <>
      {/* Desktop permanent Liquid Glass sidebar (>= 900px / lg) */}
      <aside className="hidden lg:flex h-full shrink-0 flex-col">
        {renderNavContent(isCollapsed, false)}
      </aside>

      {/* Mobile iOS-style floating Liquid Glass bottom Tab Bar (< lg) */}
      <nav
        aria-label="Mobile Navigation"
        className="apple-glass fixed bottom-[calc(env(safe-area-inset-bottom)+10px)] left-1/2 z-40 flex w-[min(94vw,420px)] -translate-x-1/2 items-center justify-around rounded-[28px] p-1 shadow-apple-sheet lg:hidden"
      >
        {MOBILE_PRIMARY_TABS.map(tab => {
          const isActive = activeScreen === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleItemClick(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[22px] px-1 py-1 text-[10.5px] font-medium transition-colors',
                isActive
                  ? 'bg-apple-fill2 text-apple-accentText font-semibold'
                  : 'text-apple-label2 hover:text-apple-label'
              )}
            >
              {tab.icon}
              <span className="truncate">{tab.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            sound.play('click');
            onOpenMobile?.();
          }}
          aria-label="More screens"
          className={cn(
            'relative flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[22px] px-1 py-1 text-[10.5px] font-medium transition-colors',
            !isPrimaryTabActive
              ? 'bg-apple-fill2 text-apple-accentText font-semibold'
              : 'text-apple-label2 hover:text-apple-label'
          )}
        >
          <MoreHorizontal size={17} strokeWidth={1.75} />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Drawer Sheet for full screen list */}
      {isMobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
          className="fixed inset-0 z-50 flex lg:hidden"
        >
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full animate-fade-in">
            {renderNavContent(false, true)}
          </div>
        </div>
      )}
    </>
  );
};
