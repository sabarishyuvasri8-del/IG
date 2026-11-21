import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, RefreshCw, PlayCircle, CircleHelp, Compass, Navigation, ShieldAlert, FileText, ClipboardList, Terminal, Search } from 'lucide-react';
import { cn } from '../utils/cn';
import type { ScreenId } from './Sidebar';
import type { RiskItem, ArchitectureDecision, RecommendedAction } from '../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  risks: RiskItem[];
  decisions: ArchitectureDecision[];
  actions: RecommendedAction[];
  onNavigate: (screen: ScreenId) => void;
  onSelectRisk: (risk: RiskItem) => void;
  onRefresh: () => void;
  onToggleDemoTour: () => void;
  onOpenShortcuts: () => void;
}

type PaletteItem = {
  id: string;
  section: 'Navigate' | 'Active Risks' | 'ADR Library' | 'Staged Actions' | 'Commands';
  label: string;
  sub?: string;
  icon: React.ReactNode;
  keywords?: string;
  run: () => void;
};

const SCREEN_ITEMS: { id: ScreenId; label: string; sub: string }[] = [
  { id: 'command-center', label: 'Command Center', sub: 'Executive release dashboard' },
  { id: 'risk-explorer', label: 'Risk Explorer', sub: 'Investigate and triage risks' },
  { id: 'dependency-map', label: 'Dependency Map', sub: 'Interactive system graph' },
  { id: 'ai-investigator', label: 'AI Investigator', sub: 'Grounded engineering Q&A' },
  { id: 'release-guardian', label: 'Release Guardian', sub: 'Deploy-now simulation' },
  { id: 'decision-intel', label: 'Decision Intel', sub: 'ADR knowledge base' },
  { id: 'action-center', label: 'Action Center', sub: 'Human-approved workflows' },
  { id: 'settings', label: 'Settings', sub: 'Integrations and environment' },
];

const SECTION_ORDER: PaletteItem['section'][] = [
  'Commands',
  'Navigate',
  'Active Risks',
  'ADR Library',
  'Staged Actions',
];

/* Lightweight fuzzy match: all query tokens must appear in the haystack.
   Good enough for a palette (order-preserving, no per-char DP cost). */
const matches = (haystack: string, query: string): boolean => {
  const h = haystack.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every(tok => h.includes(tok));
};

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  risks,
  decisions,
  actions,
  onNavigate,
  onSelectRisk,
  onRefresh,
  onToggleDemoTour,
  onOpenShortcuts,
}) => {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset on open; refocus so typing works immediately
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setCursor(0);
      // slight defer so the input exists after the animation frame
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen]);

  const items = useMemo<PaletteItem[]>(() => {
    const nav: PaletteItem[] = SCREEN_ITEMS.map(s => ({
      id: `nav-${s.id}`,
      section: 'Navigate',
      label: s.label,
      sub: s.sub,
      icon: <Navigation size={15} strokeWidth={1.8} />,
      keywords: `${s.sub} screen go to`,
      run: () => onNavigate(s.id),
    }));

    const cmds: PaletteItem[] = [
      {
        id: 'cmd-deploy-check',
        section: 'Commands',
        label: 'Run Deploy Check',
        sub: 'Open Release Guardian simulation',
        icon: <PlayCircle size={15} strokeWidth={1.8} />,
        keywords: 'simulate deploy release gate readiness',
        run: () => onNavigate('release-guardian'),
      },
      {
        id: 'cmd-refresh',
        section: 'Commands',
        label: 'Refresh All Data',
        sub: 'Re-sync with the backend',
        icon: <RefreshCw size={15} strokeWidth={1.8} />,
        keywords: 'sync reload fetch',
        run: () => onRefresh(),
      },
      {
        id: 'cmd-tour',
        section: 'Commands',
        label: 'Guided Demo Tour',
        sub: 'Start / stop the walkthrough',
        icon: <Compass size={15} strokeWidth={1.8} />,
        keywords: 'demo walkthrough onboarding',
        run: () => onToggleDemoTour(),
      },
      {
        id: 'cmd-shortcuts',
        section: 'Commands',
        label: 'Keyboard Shortcuts',
        sub: 'Show the shortcut reference',
        icon: <CircleHelp size={15} strokeWidth={1.8} />,
        keywords: 'hotkeys help keys',
        run: () => onOpenShortcuts(),
      },
    ];

    const riskItems: PaletteItem[] = risks.slice(0, 50).map(r => ({
      id: `risk-${r.id}`,
      section: 'Active Risks',
      label: r.title,
      sub: `${r.severity} · ${r.category.replace(/_/g, ' ').toLowerCase()}${r.relatedIssueKeys[0] ? ` · ${r.relatedIssueKeys[0]}` : ''}`,
      icon: <ShieldAlert size={15} strokeWidth={1.8} className="text-rose-400" />,
      keywords: `${r.severity} ${r.category} ${r.relatedIssueKeys.join(' ')} risk triage mitigation`,
      run: () => {
        onSelectRisk(r);
        onNavigate('risk-explorer');
      },
    }));

    const adrs: PaletteItem[] = decisions.slice(0, 50).map(d => ({
      id: `adr-${d.id}`,
      section: 'ADR Library',
      label: d.title,
      sub: `${d.status ?? 'Decision'}${d.id ? ` · ${d.id}` : ''}`,
      icon: <FileText size={15} strokeWidth={1.8} className="text-violet-300" />,
      keywords: `architecture decision record confluence ${d.status ?? ''}`,
      run: () => onNavigate('decision-intel'),
    }));

    const staged: PaletteItem[] = actions.slice(0, 50).map(a => ({
      id: `act-${a.id}`,
      section: 'Staged Actions',
      label: a.title,
      sub: `${a.actionType.replace(/_/g, ' ').toLowerCase()} · ${(a.status ?? '').toLowerCase()}`,
      icon: <ClipboardList size={15} strokeWidth={1.8} className="text-cyan-300" />,
      keywords: `action stage execute approve workflow ${a.status ?? ''}`,
      run: () => onNavigate('action-center'),
    }));

    return [...cmds, ...nav, ...riskItems, ...adrs, ...staged];
  }, [risks, decisions, actions, onNavigate, onSelectRisk, onRefresh, onToggleDemoTour, onOpenShortcuts]);

  const filtered = useMemo(() => {
    if (!query.trim()) return items;
    return items.filter(it => matches(`${it.label} ${it.sub ?? ''} ${it.keywords ?? ''}`, query));
  }, [items, query]);

  const grouped = useMemo(() => {
    const map = new Map<PaletteItem['section'], PaletteItem[]>();
    for (const it of filtered) {
      if (!map.has(it.section)) map.set(it.section, []);
      map.get(it.section)!.push(it);
    }
    return SECTION_ORDER.filter(s => map.has(s)).map(s => ({ section: s, list: map.get(s)! }));
  }, [filtered]);

  const flat = useMemo(() => grouped.flatMap(g => g.list), [grouped]);

  // Keep cursor valid
  useEffect(() => {
    setCursor(c => Math.min(c, Math.max(0, flat.length - 1)));
  }, [flat.length]);

  // Keyboard nav inside the palette
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCursor(c => Math.min(c + 1, flat.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCursor(c => Math.max(c - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const item = flat[cursor];
        if (item) {
          onClose();
          item.run();
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOpen, flat, cursor, onClose]);

  // Scroll cursor into view
  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [cursor, flat.length]);

  if (!isOpen) return null;

  let idx = -1;
  return (
    <div className="fixed inset-0 z-[95] flex items-start justify-center p-4 pt-[12vh]">
      <div
        className="absolute inset-0 bg-sentinel-950/80 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div
        className="relative flex max-h-[64vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-600/50 bg-sentinel-850 shadow-lift animate-scale-in"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
      >
        {/* Search field */}
        <div className="flex items-center gap-3 border-b border-slate-700/40 px-5 py-4">
          <Search size={16} strokeWidth={1.8} className="shrink-0 text-slate-500" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            placeholder="Search screens, risks, ADRs, actions…"
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd className="rounded-md border border-slate-600/60 bg-sentinel-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-400">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2">
          {flat.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <Terminal size={18} strokeWidth={1.8} className="text-slate-600" />
              <p className="text-[13px] text-slate-400">No matches for "{query}"</p>
              <p className="text-xs text-slate-600">Try a screen name, Jira key, or ADR title.</p>
            </div>
          ) : (
            grouped.map(group => (
              <div key={group.section} className="mb-1 last:mb-0">
                <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-600">
                  {group.section}
                </p>
                {group.list.map(item => {
                  const i = ++idx;
                  const active = i === cursor;
                  return (
                    <button
                      key={item.id}
                      data-active={active || undefined}
                      onMouseEnter={() => setCursor(i)}
                      onClick={() => {
                        onClose();
                        item.run();
                      }}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-100',
                        active ? 'bg-cyan-500/10' : 'hover:bg-slate-700/20'
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border',
                          active
                            ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                            : 'border-slate-700/50 bg-sentinel-900 text-slate-400'
                        )}
                      >
                        {item.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-slate-100">
                          {item.label}
                        </span>
                        {item.sub && (
                          <span className="block truncate text-[11px] text-slate-500">{item.sub}</span>
                        )}
                      </span>
                      {active && (
                        <CornerDownLeft size={14} strokeWidth={1.8} className="shrink-0 text-cyan-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer hints */}
        <div className="flex items-center gap-4 border-t border-slate-700/40 px-5 py-2.5 text-[10px] font-medium text-slate-600">
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border border-slate-600/60 bg-sentinel-900 px-1.5 py-0.5 font-mono">↑↓</kbd>
            navigate
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border border-slate-600/60 bg-sentinel-900 px-1.5 py-0.5 font-mono">↵</kbd>
            run
          </span>
          <span className="ml-auto tabular-nums">{flat.length} results</span>
        </div>
      </div>
    </div>
  );
};
export default CommandPalette;
