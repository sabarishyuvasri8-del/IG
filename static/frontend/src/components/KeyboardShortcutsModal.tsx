import React from 'react';
import { Command, X } from 'lucide-react';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose
}) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: '1', description: 'Command Center Dashboard' },
    { key: '2', description: 'Risk Intelligence Explorer' },
    { key: '3', description: 'Interactive Dependency Map' },
    { key: '4', description: 'SENTINEL AI Investigator (Rovo)' },
    { key: '5', description: 'Release Guardian (Deployment Simulator)' },
    { key: '6', description: 'Decision Intelligence & ADRs' },
    { key: '7', description: 'Action Center & Governance' },
    { key: '8', description: 'Integration Diagnostics & Settings' },
    { key: 'T', description: 'Toggle Hackathon Guided Walkthrough' },
    { key: '?', description: 'Show / Hide Keyboard Shortcuts' },
    { key: 'Esc', description: 'Dismiss Modals & Drawers' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-md bg-sentinel-900 border border-slate-800 rounded-2xl p-6 shadow-2xl relative space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-cyan-400">
              <Command className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">Keyboard Shortcuts</h3>
              <p className="text-[11px] text-slate-400">Enterprise navigation hotkeys</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {shortcuts.map((sc, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-2 rounded-lg bg-slate-950/70 border border-slate-800/80 text-xs"
            >
              <span className="text-slate-300">{sc.description}</span>
              <kbd className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-[11px] text-cyan-300 font-bold shadow-sm">
                {sc.key}
              </kbd>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="h-9 px-4 flex items-center justify-center bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

