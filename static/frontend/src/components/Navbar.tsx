import React, { useEffect, useState } from 'react';
import {
  RefreshCw,
  PlayCircle,
  CircleHelp,
  Compass,
  Cloud,
  CloudOff,
  Search,
  CircleCheck,
  Menu,
  Volume2,
  VolumeX,
  Clock,
  PanelLeftClose,
  PanelLeft,
  ChevronRight,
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
      className={cn(
        'hidden items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium lg:inline-flex',
        isLoading
          ? 'bg-[#007aff]/12 text-apple-accentText'
          : 'bg-apple-fill2 text-apple-label2'
      )}
      title={lastSyncedAt ? `Last sync: ${new Date(lastSyncedAt).toLocaleTimeString()}` : 'Not synced yet'}
    >
      {isLoading ? (
        <RefreshCw size={12} className="animate-spin" />
      ) : (
        <CircleCheck size={12} className="text-apple-greenText" />
      )}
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
    <header className="apple-glass-bar sticky top-0 z-30 flex shrink-0 items-center justify-between gap-3 border-b border-apple-separator px-4 sm:px-6 py-2.5">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onToggleMobileMenu();
            }}
            aria-label="Open navigation drawer"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-apple-fill2 text-apple-label transition-colors hover:bg-apple-fill lg:hidden"
          >
            <Menu size={18} strokeWidth={1.8} />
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
            className="hidden lg:flex h-9 w-9 items-center justify-center rounded-full bg-apple-fill2 text-apple-label2 hover:bg-apple-fill hover:text-apple-label transition-colors"
          >
            {isSidebarCollapsed ? (
              <PanelLeft size={16} strokeWidth={1.8} />
            ) : (
              <PanelLeftClose size={16} strokeWidth={1.8} />
            )}
          </button>
        )}

        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-apple-label2">
          <span className="hidden sm:inline font-medium">Atlas Core</span>
          <ChevronRight size={13} className="hidden sm:inline text-apple-label3" aria-hidden="true" />
          <h2 className="truncate text-[15px] sm:text-[16px] font-semibold tracking-[-0.01em] text-apple-label">
            {currentScreenTitle}
          </h2>
        </nav>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <span
          title="Release 2.8.0 Deployment Target: Nov 22, 2026"
          className="hidden xl:inline-flex items-center gap-1.5 rounded-full bg-apple-fill2 px-3 py-1 text-[12px] font-medium text-apple-label2"
        >
          <Clock size={12} className="text-apple-orangeText" />
          <span>Release in 3d</span>
        </span>

        <SyncStatus lastSyncedAt={lastSyncedAt} isLoading={isLoading} />

        {/* Command Palette Trigger */}
        <button
          type="button"
          onClick={() => {
            sound.play('click');
            onOpenPalette();
          }}
          title="Search everything (⌘K)"
          className="hidden items-center gap-2 rounded-full bg-apple-fill2 px-3 py-1.5 text-[12.5px] text-apple-label2 transition-colors hover:bg-apple-fill hover:text-apple-label sm:flex"
        >
          <Search size={13} strokeWidth={1.8} />
          <span className="hidden md:inline">Search…</span>
          <kbd className="rounded bg-apple-cell px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-apple-label2 shadow-sm">
            ⌘K
          </kbd>
        </button>

        {/* Environment pill */}
        <span
          className={cn(
            'hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold md:inline-flex',
            isSandboxMode
              ? 'bg-[#ff9500]/14 text-apple-orangeText'
              : 'bg-[#34c759]/14 text-apple-greenText'
          )}
        >
          {isSandboxMode ? <CloudOff size={12} /> : <Cloud size={12} />}
          {isSandboxMode ? 'Sandbox' : 'Live'}
        </span>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            sound.play('click');
            onQuickSimulate();
          }}
          className="hidden sm:inline-flex rounded-full"
        >
          <PlayCircle size={15} />
          Deploy Check
        </Button>

        <IconButton
          icon={
            soundEnabled ? (
              <Volume2 size={16} strokeWidth={1.8} />
            ) : (
              <VolumeX size={16} strokeWidth={1.8} />
            )
          }
          label={soundEnabled ? 'Mute audio feedback' : 'Enable audio feedback'}
          onClick={handleToggleSound}
          active={soundEnabled}
        />

        <IconButton
          icon={<Compass size={16} strokeWidth={1.8} />}
          label="Toggle guided demo tour"
          onClick={() => {
            sound.play('click');
            onToggleDemoTour();
          }}
          active={isDemoTourActive}
        />

        <IconButton
          icon={<CircleHelp size={16} strokeWidth={1.8} />}
          label="Keyboard shortcuts (?)"
          onClick={() => {
            sound.play('click');
            onOpenShortcuts();
          }}
        />

        <IconButton
          icon={
            <RefreshCw
              size={16}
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
    </header>
  );
};
