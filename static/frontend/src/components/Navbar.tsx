import React, { useEffect, useState } from 'react';
import {
  RefreshCw,
  CircleHelp,
  Compass,
  Search,
  Menu,
  Volume2,
  VolumeX,
  PanelLeftClose,
  PanelLeft,
  ChevronRight,
  Play,
} from 'lucide-react';
import { Button, IconButton } from './ui';
import { cn } from '../utils/cn';
import { sound } from '../utils/sound';

const relative = (ts: number | null): string => {
  if (!ts) return 'never';
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

const SyncStatus: React.FC<{ lastSyncedAt: number | null; isLoading: boolean }> = ({
  lastSyncedAt,
  isLoading,
}) => {
  const [, forceTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => forceTick(n => n + 1), 5000);
    return () => clearInterval(t);
  }, []);

  return (
    <span
      className="hidden items-center gap-1.5 text-[12px] font-medium text-apple-label2 xl:inline-flex"
      title={lastSyncedAt ? `Last sync: ${new Date(lastSyncedAt).toLocaleTimeString()}` : 'Not synced yet'}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          isLoading ? 'bg-apple-accent animate-pulse' : 'bg-apple-green'
        )}
        aria-hidden="true"
      />
      <span className="tabular-nums">{isLoading ? 'Syncing…' : `Synced ${relative(lastSyncedAt)}`}</span>
    </span>
  );
};

export const Navbar: React.FC<{
  currentScreenTitle: string;
  isSandboxMode: boolean;
  onRefresh: () => void;
  isLoading: boolean;
  lastSyncedAt: number | null;
  onOpenPalette: () => void;
  onQuickSimulate: () => void;
  onToggleDemoTour: () => void;
  isDemoTourActive: boolean;
  onOpenShortcuts: () => void;
  onToggleMobileMenu?: () => void;
  onToggleCollapse?: () => void;
  isSidebarCollapsed?: boolean;
}> = ({
  currentScreenTitle,
  isSandboxMode,
  onRefresh,
  isLoading,
  lastSyncedAt,
  onOpenPalette,
  onQuickSimulate,
  onToggleDemoTour,
  isDemoTourActive,
  onOpenShortcuts,
  onToggleMobileMenu,
  onToggleCollapse,
  isSidebarCollapsed,
}) => {
  const [soundEnabled, setSoundEnabled] = useState(sound.isEnabled());

  const handleToggleSound = () => {
    const next = sound.toggle();
    setSoundEnabled(next);
  };

  return (
    <header className="apple-glass-bar sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-apple-separator px-4 sm:px-6">
      {/* Left: Sidebar toggle + macOS Window Title / Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2.5">
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onToggleMobileMenu();
            }}
            aria-label="Open navigation drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-apple-fill2 text-apple-label transition-colors hover:bg-apple-fill lg:hidden"
          >
            <Menu size={17} strokeWidth={1.8} />
          </button>
        )}

        {onToggleCollapse && (
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onToggleCollapse();
            }}
            aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isSidebarCollapsed ? 'Expand sidebar ([)' : 'Collapse sidebar ([)'}
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-[8px] text-apple-label2 hover:bg-apple-fill2 hover:text-apple-label transition-colors"
          >
            {isSidebarCollapsed ? (
              <PanelLeft size={17} strokeWidth={1.8} />
            ) : (
              <PanelLeftClose size={17} strokeWidth={1.8} />
            )}
          </button>
        )}

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13.5px]">
          <span className="hidden sm:inline font-medium text-apple-label2">Atlas Core</span>
          <ChevronRight size={13} className="hidden sm:inline text-apple-label3" aria-hidden="true" />
          <h2 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-apple-label">
            {currentScreenTitle}
          </h2>
        </nav>
      </div>

      {/* Center: Spotlight-style Search Pill */}
      <div className="hidden md:flex flex-1 justify-center max-w-sm">
        <button
          type="button"
          onClick={() => {
            sound.play('click');
            onOpenPalette();
          }}
          title="Search everything (⌘K)"
          className="flex h-8 w-full items-center justify-between gap-2 rounded-full bg-apple-fill2 px-3.5 text-[13px] text-apple-label2 transition-colors hover:bg-apple-fill hover:text-apple-label"
        >
          <span className="flex items-center gap-2">
            <Search size={13.5} strokeWidth={1.8} />
            <span>Search SENTINEL…</span>
          </span>
          <kbd className="rounded bg-apple-cell px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-apple-label2 shadow-sm">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: Calm Apple Toolbar Actions */}
      <div className="flex items-center gap-2">
        <SyncStatus lastSyncedAt={lastSyncedAt} isLoading={isLoading} />

        {isSandboxMode && (
          <span className="hidden sm:inline-flex items-center rounded-full bg-[#ff9500]/14 px-2.5 py-0.5 text-[11.5px] font-semibold text-apple-orangeText">
            Sandbox
          </span>
        )}

        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            sound.play('click');
            onQuickSimulate();
          }}
          className="hidden sm:inline-flex rounded-full"
        >
          <Play size={12} fill="currentColor" />
          Deploy Check
        </Button>

        <div className="flex items-center gap-1">
          <IconButton
            icon={<Search size={15} strokeWidth={1.8} />}
            label="Search (⌘K)"
            onClick={() => {
              sound.play('click');
              onOpenPalette();
            }}
          />
          <IconButton
            icon={
              soundEnabled ? (
                <Volume2 size={15} strokeWidth={1.8} />
              ) : (
                <VolumeX size={15} strokeWidth={1.8} />
              )
            }
            label={soundEnabled ? 'Mute audio feedback' : 'Enable audio feedback'}
            onClick={handleToggleSound}
            active={soundEnabled}
          />
          <IconButton
            icon={<Compass size={15} strokeWidth={1.8} />}
            label="Toggle guided demo tour"
            onClick={() => {
              sound.play('click');
              onToggleDemoTour();
            }}
            active={isDemoTourActive}
          />
          <IconButton
            icon={<CircleHelp size={15} strokeWidth={1.8} />}
            label="Keyboard shortcuts (?)"
            onClick={() => {
              sound.play('click');
              onOpenShortcuts();
            }}
          />
          <IconButton
            icon={
              <RefreshCw
                size={15}
                strokeWidth={1.8}
                className={isLoading ? 'animate-spin' : undefined}
              />
            }
            label="Refresh data"
            onClick={() => {
              sound.play('click');
              onRefresh();
            }}
            disabled={isLoading}
          />
        </div>
      </div>
    </header>
  );
};
