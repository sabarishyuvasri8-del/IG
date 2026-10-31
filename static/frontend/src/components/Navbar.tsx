import React from 'react';
import { Shield, Sparkles, Activity, RefreshCw, Compass, Command } from 'lucide-react';

interface NavbarProps {
  currentScreenTitle: string;
  isSandboxMode: boolean;
  onRefresh: () => void;
  isLoading: boolean;
  onQuickSimulate: () => void;
  onToggleDemoTour: () => void;
  isDemoTourActive: boolean;
  onOpenShortcuts: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentScreenTitle,
  isSandboxMode,
  onRefresh,
  isLoading,
  onQuickSimulate,
  onToggleDemoTour,
  isDemoTourActive,
  onOpenShortcuts
}) => {
  return (
    <header className="h-16 px-6 bg-sentinel-950/80 backdrop-blur border-b border-slate-800/80 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Shield className="w-5 h-5 text-slate-950 font-bold" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold tracking-wider text-base bg-gradient-to-r from-slate-100 via-cyan-200 to-cyan-400 bg-clip-text text-transparent">
                SENTINEL
              </span>
              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/50">
                v1.0
              </span>
            </div>
            <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
              <span>PROJECT: ATLAS (Atlas Platform)</span>
              <span>•</span>
              <span className="text-cyan-400 font-medium">TARGET: v2.8.0</span>
            </div>
          </div>
        </div>

        <div className="hidden md:block h-5 w-px bg-slate-800 mx-2" />

        <div className="hidden md:block text-sm font-semibold text-slate-200">
          {currentScreenTitle}
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {/* Demo Tour Toggle Button */}
        <button
          onClick={onToggleDemoTour}
          className={`h-9 flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
            isDemoTourActive
              ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-md shadow-cyan-500/20'
              : 'bg-slate-900 text-slate-300 border-slate-700/80 hover:text-cyan-300 hover:border-cyan-500/40'
          }`}
          title="Interactive Hackathon Demo Walkthrough"
        >
          <Compass className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">Guided Demo Tour</span>
        </button>

        {/* Environment Badge */}
        <div className="hidden lg:flex items-center gap-1.5 px-3 h-9 rounded-lg text-xs font-mono border bg-slate-900 border-slate-700/80">
          <span className={`w-2 h-2 rounded-full ${isSandboxMode ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
          <span className="text-slate-300">
            {isSandboxMode ? 'Sandbox Mode' : 'Live Tenant'}
          </span>
        </div>

        {/* Deploy Now Shortcut */}
        <button
          onClick={onQuickSimulate}
          className="h-9 flex items-center gap-2 px-3.5 bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white rounded-lg text-xs font-semibold shadow-lg shadow-rose-600/25 transition-all transform hover:scale-[1.02]"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">What Happens If We Deploy Now?</span>
          <span className="sm:hidden">Deploy Gate</span>
        </button>

        {/* Keyboard Shortcuts Button */}
        <button
          onClick={onOpenShortcuts}
          className="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-cyan-400 hover:bg-slate-800/80 rounded-lg transition-colors border border-slate-800"
          title="Keyboard Shortcuts (?)"
        >
          <Command className="w-4 h-4" />
        </button>

        {/* Refresh */}
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-cyan-400 hover:bg-slate-800/80 rounded-lg transition-colors border border-slate-800"
          title="Refresh Connected Atlassian Data"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-cyan-400' : ''}`} />
        </button>
      </div>
    </header>
  );
};
