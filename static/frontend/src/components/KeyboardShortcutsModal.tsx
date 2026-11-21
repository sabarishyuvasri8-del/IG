import React, { useEffect } from 'react';
import { Command, X } from 'lucide-react';
import { Button } from './ui';
import { cn } from '../utils/cn';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const GROUPS: { heading: string; items: { key: string; description: string }[] }[] = [
  {
    heading: 'Navigation',
    items: [
      { key: '1', description: 'Command Center' },
      { key: '2', description: 'Risk Explorer' },
      { key: '3', description: 'Dependency Map' },
      { key: '4', description: 'AI Investigator' },
      { key: '5', description: 'Release Guardian' },
      { key: '6', description: 'Decision Intelligence' },
      { key: '7', description: 'Action Center' },
      { key: '8', description: 'Settings' },
    ],
  },
  {
    heading: 'Global',
    items: [
      { key: '⌘K', description: 'Command palette — search everything' },
      { key: 'P', description: 'Open / close the palette (no meta key)' },
      { key: 'T', description: 'Toggle guided demo tour' },
      { key: '?', description: 'Show / hide this panel' },
      { key: 'Esc', description: 'Dismiss modals' },
    ],
  },
];

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-sentinel-950/80 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div
        className={cn(
          'relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-600/50 bg-sentinel-850 shadow-lift animate-scale-in'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-700/40 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <Command size={15} strokeWidth={1.8} />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-50">Keyboard Shortcuts</h3>
              <p className="text-[11px] text-slate-500">Navigate without leaving the keyboard</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-700/40 hover:text-slate-200"
            aria-label="Close shortcuts"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 px-6 py-5">
          {GROUPS.map(group => (
            <div key={group.heading}>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                {group.heading}
              </p>
              <div className="space-y-1">
                {group.items.map(sc => (
                  <div
                    key={sc.key}
                    className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] text-slate-300 transition-colors hover:bg-slate-700/20"
                  >
                    <span>{sc.description}</span>
                    <kbd className="rounded-md border border-slate-600/60 bg-sentinel-900 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-300">
                      {sc.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-700/40 px-6 py-3.5">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};
