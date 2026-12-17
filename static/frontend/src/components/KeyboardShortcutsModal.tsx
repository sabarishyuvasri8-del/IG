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
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
      <div
        className="absolute inset-0 bg-black/35 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div
        className={cn(
          'apple-glass relative w-full max-w-md overflow-hidden rounded-[22px] shadow-apple-sheet animate-scale-in'
        )}
      >
        <div className="flex items-center justify-between border-b border-apple-separator px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#007aff]/12 text-apple-accentText">
              <Command size={15} strokeWidth={1.8} />
            </span>
            <div>
              <h3 className="text-[15px] font-semibold text-apple-label">Keyboard Shortcuts</h3>
              <p className="text-[12px] text-apple-label2">Navigate without leaving the keyboard</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-apple-fill2 text-apple-label2 transition-colors hover:bg-apple-fill hover:text-apple-label"
            aria-label="Close shortcuts"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          {GROUPS.map(group => (
            <div key={group.heading}>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-apple-label2">
                {group.heading}
              </p>
              <div className="space-y-1">
                {group.items.map(sc => (
                  <div
                    key={sc.key}
                    className="flex items-center justify-between rounded-[10px] px-2.5 py-1.5 text-[13.5px] text-apple-label transition-colors hover:bg-apple-fill2"
                  >
                    <span>{sc.description}</span>
                    <kbd className="rounded-[6px] bg-apple-fill2 px-2 py-0.5 font-mono text-[11.5px] font-semibold text-apple-accentText">
                      {sc.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end border-t border-apple-separator px-6 py-3.5">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
};
