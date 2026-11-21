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

/** Relative "x s ago" label that ticks every 5s. */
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
        'hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium lg:inline-flex',
        isLoading
          ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
          : 'border-slate-700/40 bg-sentinel-900/60 text-slate-400'
      )}
      title={lastSyncedAt ? `Last sync: ${new Date(lastSyncedAt).toLocaleTimeString()}` : 'Not synced yet'}
    >
      {isLoading ? (
        <RefreshCw size={12} className="animate-spin" />
      ) : (
        <CircleCheck size={12} className="text-emerald-400" />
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
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-700/40 bg-sentinel-900/60 px-4 sm:px-6 py-2.5 sm:py-3 backdrop-blur">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onToggleMobileMenu();
            }}
            aria-label="Open navigation drawer"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/60 bg-sentinel-850 text-slate-300 transition-colors hover:border-slate-600 hover:text-white lg:hidden"
          >
            <Menu size={16} strokeWidth={1.8} />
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
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/60 bg-sentinel-850 text-slate-400 hover:text-slate-200 transition-colors"
          >
            {isSidebarCollapsed ? (
              <PanelLeft size={16} strokeWidth={1.8} />
            ) : (
              <PanelLeftClose size={16} strokeWidth={1.8} />
            )}
          </button>
        )}

        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-400">
          <span className="hidden sm:inline font-medium text-slate-400">Atlas Core</span>
          <ChevronRight size={13} className="hidden sm:inline text-slate-600" />
          <h2 className="truncate text-[14px] sm:text-[15px] font-semibold tracking-tight text-slate-100">
            {currentScreenTitle}
          </h2>
        </nav>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5">
        {/* Release SLA Milestone indicator */}
        <span
          title="Release 2.8.0 Deployment Target: Nov 22, 2026"
          className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono text-slate-400 bg-white/[0.03] border border-white/[0.06]"
        >
          <Clock size={12} className="text-amber-400" />
          <span>Release in 3d</span>
        </span>

        <SyncStatus lastSyncedAt={lastSyncedAt} isLoading={isLoading} />

        {/* Palette trigger */}
        <button
          onClick={() => {
            sound.play('click');
            onOpenPalette();
          }}
          title="Command palette (⌘K)"
          className="hidden items-center gap-2 rounded-lg border border-slate-700/50 bg-sentinel-900/80 px-2.5 sm:px-3 py-1.5 text-[12px] text-slate-500 transition-colors duration-150 hover:border-cyan-500/40 hover:text-slate-300 sm:flex"
        >
          <Search size={13} strokeWidth={1.8} />
          <span className="hidden md:inline">Search everything…</span>
          <kbd className="rounded border border-slate-600/60 bg-sentinel-850 px-1.5 font-mono text-[10px] font-bold text-slate-400">
            ⌘K
          </kbd>
        </button>

        {/* Environment pill */}
        <span
          className={cn(
            'hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold md:inline-flex',
            isSandboxMode
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
          )}
        >
          {isSandboxMode ? <CloudOff size={12} /> : <Cloud size={12} />}
          {isSandboxMode ? 'SANDBOX' : 'LIVE'}
        </span>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            sound.play('click');
            onQuickSimulate();
          }}
          className="hidden sm:inline-flex"
        >
          <PlayCircle size={15} />
          Deploy Check
        </Button>

        {/* Audio feedback toggle */}
        <IconButton
          icon={soundEnabled ? <Volume2 size={16} strokeWidth={1.8} /> : <VolumeX size={16} strokeWidth={1.8} className="text-slate-500" />}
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
              className={isLoading ? 'animate-spin text-cyan-400' : undefined}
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
