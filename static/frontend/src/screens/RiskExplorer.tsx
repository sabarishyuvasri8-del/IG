import React, { useMemo, useState } from 'react';
import {
  Search,
  Download,
  ExternalLink,
  ChevronRight,
  Clock,
  User,
  SearchX,
  ArrowRight,
  CheckCircle2,
  Grid3X3,
  FileSpreadsheet,
  ShieldAlert,
  Sparkles,
  Check,
  BellOff,
  LayoutGrid,
  Table as TableIcon,
  CheckSquare,
  Square,
  ArrowUpDown,
  Layers,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import {
  Card,
  PageHeader,
  Badge,
  Button,
  Chip,
  SearchInput,
  Select,
  EmptyState,
  ConfidenceMeter,
  EnvKey,
  ProvenanceBadge,
  IconButton,
} from '../components/ui';
import { SeverityBadge } from '../components/SeverityBadge';
import { RiskItem, RiskCategory, RiskClassification } from '../types';
import { sound } from '../utils/sound';
import { cn } from '../utils/cn';

export interface RiskExplorerProps {
  risks: RiskItem[];
  selectedRisk: RiskItem | null;
  onSelectRisk: (risk: RiskItem) => void;
  onShowToast?: (title: string, message?: string, type?: 'success' | 'info' | 'warn' | 'error') => void;
  onMitigate: (risk: RiskItem) => void;
}

const SEVERITIES = ['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const;

const CLASSIFICATIONS: { value: string; label: string }[] = [
  { value: 'ALL', label: 'All Classifications' },
  { value: 'CONFIRMED_BLOCKER', label: 'Confirmed Blocker' },
  { value: 'POTENTIAL_RISK', label: 'Potential Risk' },
  { value: 'AI_HYPOTHESIS', label: 'AI Hypothesis' },
];

const CATEGORY_LABELS: Record<RiskCategory, string> = {
  RELEASE: 'Release',
  DEPENDENCY: 'Dependency',
  ARCHITECTURE: 'Architecture',
  OWNERSHIP: 'Ownership',
  TESTING: 'Testing',
  SECURITY_WORKFLOW: 'Security Workflow',
  OPERATIONAL: 'Operational',
};

const SEVERITY_WEIGHT: Record<string, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

const relativeTime = (iso: string): string => {
  const t = new Date(iso).getTime();
  if (!iso || Number.isNaN(t)) return '—';
  const diff = Date.now() - t;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
};

export const RiskExplorer: React.FC<RiskExplorerProps> = ({
  risks,
  selectedRisk,
  onSelectRisk,
  onShowToast,
  onMitigate,
}) => {
  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState<string>('ALL');
  const [category, setCategory] = useState<string>('ALL');
  const [classification, setClassification] = useState<string>('ALL');
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [viewMode, setViewMode] = useState<'CARDS' | 'TABLE'>('CARDS');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState<'SEVERITY' | 'CONFIDENCE' | 'TITLE'>('SEVERITY');
  const [sortAsc, setSortAsc] = useState(false);
  const [detailTab, setDetailTab] = useState<'OVERVIEW' | 'EVIDENCE' | 'MITIGATION'>('OVERVIEW');

  // Local triage states for interactive review
  const [triageStatus, setTriageStatus] = useState<Record<string, 'ACKNOWLEDGED' | 'SNOOZED' | null>>({});

  const categoryOptions = useMemo(
    () => [
      { value: 'ALL', label: 'All Categories' },
      ...Object.keys(CATEGORY_LABELS).map(c => ({ value: c, label: CATEGORY_LABELS[c as RiskCategory] })),
    ],
    []
  );

  const filteredAndSortedRisks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = risks.filter(r => {
      const matchesQuery =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.relatedIssueKeys.some(k => k.toLowerCase().includes(q)) ||
        r.affectedComponents.some(c => c.toLowerCase().includes(c));
      const matchesSeverity = severity === 'ALL' || r.severity === severity;
      const matchesCategory = category === 'ALL' || r.category === category;
      const matchesClassification = classification === 'ALL' || r.classification === classification;
      return matchesQuery && matchesSeverity && matchesCategory && matchesClassification;
    });

    list.sort((a, b) => {
      let diff = 0;
      if (sortBy === 'SEVERITY') {
        diff = (SEVERITY_WEIGHT[b.severity] || 0) - (SEVERITY_WEIGHT[a.severity] || 0);
      } else if (sortBy === 'CONFIDENCE') {
        diff = b.confidence - a.confidence;
      } else if (sortBy === 'TITLE') {
        diff = a.title.localeCompare(b.title);
      }
      return sortAsc ? -diff : diff;
    });

    return list;
  }, [risks, query, severity, category, classification, sortBy, sortAsc]);

  const confirmedBlockers = useMemo(
    () => risks.filter(r => r.classification === 'CONFIRMED_BLOCKER'),
    [risks]
  );

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(filteredAndSortedRisks, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sentinel-risk-register-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    sound.play('success');
    onShowToast?.('Export Complete', `${filteredAndSortedRisks.length} risks serialized to JSON.`, 'success');
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'Title', 'Severity', 'Classification', 'Category', 'Confidence', 'Related Issues', 'Components', 'Mitigation'];
    const rows = filteredAndSortedRisks.map(r => [
      `"${r.id}"`,
      `"${r.title.replace(/"/g, '""')}"`,
      `"${r.severity}"`,
      `"${r.classification}"`,
      `"${r.category}"`,
      `${r.confidence}`,
      `"${r.relatedIssueKeys.join(', ')}"`,
      `"${r.affectedComponents.join(', ')}"`,
      `"${r.recommendedMitigation.replace(/"/g, '""')}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sentinel-risk-register-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    sound.play('success');
    onShowToast?.('Export Complete', `${filteredAndSortedRisks.length} risks exported to CSV.`, 'success');
  };

  const handleBatchStageBlockers = () => {
    if (confirmedBlockers.length === 0) return;
    confirmedBlockers.forEach(b => onMitigate(b));
    sound.play('dispatch');
    onShowToast?.(
      'Blockers Staged',
      `Staged ${confirmedBlockers.length} confirmed blocker mitigations in the Action Center.`,
      'success'
    );
  };

  const toggleSelectRisk = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    sound.play('click');
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    sound.play('click');
    if (selectedIds.size === filteredAndSortedRisks.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredAndSortedRisks.map(r => r.id)));
    }
  };

  const handleBatchStageSelected = () => {
    const items = risks.filter(r => selectedIds.has(r.id));
    items.forEach(item => onMitigate(item));
    sound.play('dispatch');
    onShowToast?.('Mitigations Staged', `Staged ${items.length} selected risk mitigation(s).`, 'success');
    setSelectedIds(new Set());
  };

  const handleTriageAction = (riskId: string, status: 'ACKNOWLEDGED' | 'SNOOZED') => {
    sound.play('click');
    setTriageStatus(prev => ({
      ...prev,
      [riskId]: prev[riskId] === status ? null : status,
    }));
    onShowToast?.(
      'Risk Triaged',
      `Marked ${riskId} as ${status.toLowerCase()}.`,
      'info'
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Risk explorer"
        description="Search, filter, and triage every engineering risk with its verified evidence chain and mitigation paths."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {confirmedBlockers.length > 0 && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleBatchStageBlockers}
              >
                <ShieldAlert className="h-3.5 w-3.5 mr-1" />
                Stage {confirmedBlockers.length} Blockers
              </Button>
            )}

            {/* View Mode Toggle */}
            <div className="flex items-center rounded-lg border border-slate-700/60 bg-sentinel-900/80 p-0.5">
              <button
                type="button"
                onClick={() => {
                  sound.play('tab');
                  setViewMode('CARDS');
                }}
                title="Cards view"
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-md transition-colors',
                  viewMode === 'CARDS'
                    ? 'bg-white/[0.08] text-slate-100'
                    : 'text-slate-500 hover:text-slate-300'
                )}
              >
                <LayoutGrid size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.play('tab');
                  setViewMode('TABLE');
                }}
                title="Data table view"
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-md transition-colors',
                  viewMode === 'TABLE'
                    ? 'bg-white/[0.08] text-slate-100'
                    : 'text-slate-500 hover:text-slate-300'
                )}
              >
                <TableIcon size={14} />
              </button>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                sound.play('click');
                setShowHeatmap(!showHeatmap);
              }}
            >
              <Grid3X3 className="h-3.5 w-3.5 mr-1" />
              {showHeatmap ? 'Hide Heatmap' : 'Risk Heatmap'}
            </Button>

            <Button variant="secondary" size="sm" onClick={handleExportCsv}>
              <FileSpreadsheet className="h-3.5 w-3.5 mr-1" strokeWidth={1.8} />
              CSV
            </Button>

            <Button variant="secondary" size="sm" onClick={handleExportJson}>
              <Download className="h-3.5 w-3.5 mr-1" strokeWidth={1.8} />
              JSON
            </Button>
          </div>
        }
      />

      {/* Bulk Action Bar (when items are selected) */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/40 bg-cyan-950/40 px-4 py-2.5 text-cyan-200 shadow-panel backdrop-blur animate-fade-in">
          <div className="flex items-center gap-2.5">
            <CheckSquare size={16} className="text-cyan-400" />
            <span className="text-[13px] font-semibold text-slate-100">
              {selectedIds.size} risk{selectedIds.size > 1 ? 's' : ''} selected
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="primary" onClick={handleBatchStageSelected}>
              Stage Mitigations
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setSelectedIds(new Set())}>
              Clear selection
            </Button>
          </div>
        </div>
      )}

      {/* Heatmap Matrix Card */}
      {showHeatmap && (
        <Card
          title="Risk Heatmap Matrix"
          subtitle="Severity vs Classification distribution — click any cell to filter the register"
          headerActions={
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSeverity('ALL');
                setClassification('ALL');
                sound.play('click');
              }}
            >
              Reset matrix filters
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-center text-xs border-collapse">
              <thead>
                <tr>
                  <th className="p-2 text-left font-semibold text-slate-500 uppercase tracking-wider text-[10px]">
                    Severity \ Class
                  </th>
                  {['CONFIRMED_BLOCKER', 'POTENTIAL_RISK', 'AI_HYPOTHESIS'].map(cls => (
                    <th key={cls} className="p-2 font-semibold text-slate-400 uppercase tracking-wider text-[10.5px]">
                      {cls.replace('_', ' ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const).map(sev => (
                  <tr key={sev} className="border-t border-slate-700/30">
                    <td className="p-2 text-left font-bold text-slate-300">
                      <span className={sev === 'CRITICAL' ? 'text-rose-400' : sev === 'HIGH' ? 'text-amber-400' : 'text-slate-400'}>
                        {sev}
                      </span>
                    </td>
                    {(['CONFIRMED_BLOCKER', 'POTENTIAL_RISK', 'AI_HYPOTHESIS'] as const).map(cls => {
                      const count = risks.filter(r => r.severity === sev && r.classification === cls).length;
                      const isMatchingFilter = severity === sev && classification === cls;

                      return (
                        <td key={cls} className="p-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              sound.play('click');
                              setSeverity(sev);
                              setClassification(cls);
                            }}
                            className={cn(
                              'w-full py-2.5 px-3 rounded-lg border transition-all text-xs font-mono font-bold tabular-nums',
                              isMatchingFilter
                                ? 'border-cyan-400 ring-2 ring-cyan-400/30'
                                : 'border-transparent',
                              count === 0
                                ? 'bg-white/[0.01] text-slate-600'
                                : sev === 'CRITICAL' && cls === 'CONFIRMED_BLOCKER'
                                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 hover:bg-rose-500/30'
                                  : sev === 'HIGH' || cls === 'CONFIRMED_BLOCKER'
                                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                                    : 'bg-cyan-500/10 text-cyan-300 border-cyan-500/20 hover:bg-cyan-500/20'
                            )}
                          >
                            {count}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Toolbar */}
      <Card bodyClassName="p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search risks, issue keys, or components…"
            icon={<Search className="h-4 w-4" strokeWidth={1.8} />}
            className="w-full xl:flex-1 xl:max-w-md"
          />
          <div className="flex flex-wrap items-center gap-2">
            {SEVERITIES.map(sev => (
              <Chip
                key={sev}
                active={severity === sev}
                onClick={() => {
                  sound.play('click');
                  setSeverity(sev);
                }}
                count={sev === 'ALL' ? risks.length : risks.filter(r => r.severity === sev).length}
              >
                {sev === 'ALL' ? 'All' : sev.charAt(0) + sev.slice(1).toLowerCase()}
              </Chip>
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-col gap-3 border-t border-slate-700/30 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={category}
              onChange={val => {
                sound.play('click');
                setCategory(val);
              }}
              options={categoryOptions}
              className="text-xs"
              aria-label="Filter by category"
            />
            <Select
              value={classification}
              onChange={val => {
                sound.play('click');
                setClassification(val);
              }}
              options={CLASSIFICATIONS}
              className="text-xs"
              aria-label="Filter by classification"
            />
            <Select
              value={sortBy}
              onChange={val => {
                sound.play('click');
                setSortBy(val as any);
              }}
              options={[
                { value: 'SEVERITY', label: 'Sort by Severity' },
                { value: 'CONFIDENCE', label: 'Sort by Confidence' },
                { value: 'TITLE', label: 'Sort by Title' },
              ]}
              className="text-xs"
            />
            <IconButton
              icon={sortAsc ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              label={sortAsc ? 'Ascending' : 'Descending'}
              onClick={() => {
                sound.play('click');
                setSortAsc(!sortAsc);
              }}
            />
          </div>
          <p className="text-xs text-slate-500">
            Showing <span className="font-semibold tabular-nums text-slate-300">{filteredAndSortedRisks.length}</span> of{' '}
            <span className="tabular-nums text-slate-400">{risks.length}</span> risks
          </p>
        </div>
      </Card>

      {/* Main View Area */}
      {viewMode === 'TABLE' ? (
        /* High-Density Data Table View */
        <Card bodyClassName="p-0" title="Risk register table">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.02]">
                  <th className="p-3 w-10 text-center">
                    <button type="button" onClick={handleSelectAll} className="text-slate-400 hover:text-white">
                      {selectedIds.size === filteredAndSortedRisks.length && filteredAndSortedRisks.length > 0 ? (
                        <CheckSquare size={14} className="text-cyan-400" />
                      ) : (
                        <Square size={14} />
                      )}
                    </button>
                  </th>
                  <th className="p-3 font-semibold text-slate-400 uppercase tracking-wider text-[10.5px]">Severity</th>
                  <th className="p-3 font-semibold text-slate-400 uppercase tracking-wider text-[10.5px]">Title &amp; Issues</th>
                  <th className="p-3 font-semibold text-slate-400 uppercase tracking-wider text-[10.5px]">Category</th>
                  <th className="p-3 font-semibold text-slate-400 uppercase tracking-wider text-[10.5px]">Classification</th>
                  <th className="p-3 font-semibold text-slate-400 uppercase tracking-wider text-[10.5px]">Confidence</th>
                  <th className="p-3 font-semibold text-slate-400 uppercase tracking-wider text-[10.5px]">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {filteredAndSortedRisks.map(risk => {
                  const isChecked = selectedIds.has(risk.id);
                  const isSelected = selectedRisk?.id === risk.id;

                  return (
                    <tr
                      key={risk.id}
                      onClick={() => {
                        sound.play('click');
                        onSelectRisk(risk);
                      }}
                      className={cn(
                        'hover:bg-white/[0.025] cursor-pointer transition-colors',
                        isSelected && 'bg-cyan-500/5'
                      )}
                    >
                      <td className="p-3 text-center" onClick={e => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={e => toggleSelectRisk(risk.id, e)}
                          className="text-slate-400 hover:text-white"
                        >
                          {isChecked ? <CheckSquare size={14} className="text-cyan-400" /> : <Square size={14} />}
                        </button>
                      </td>
                      <td className="p-3">
                        <SeverityBadge severity={risk.severity} />
                      </td>
                      <td className="p-3">
                        <p className="font-semibold text-slate-200">{risk.title}</p>
                        <p className="font-mono text-[10.5px] text-slate-500 mt-0.5">
                          {risk.relatedIssueKeys.join(' · ') || 'No linked issues'}
                        </p>
                      </td>
                      <td className="p-3">
                        <Badge tone="slate">{CATEGORY_LABELS[risk.category]}</Badge>
                      </td>
                      <td className="p-3">
                        <span className="text-[11px] font-medium text-slate-300">
                          {risk.classification.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="p-3">
                        <ConfidenceMeter value={risk.confidence} />
                      </td>
                      <td className="p-3" onClick={e => e.stopPropagation()}>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            sound.play('dispatch');
                            onMitigate(risk);
                          }}
                        >
                          Mitigate
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        /* Split Cards View (Master Detail) */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
          {/* List */}
          <Card
            title="Risk register"
            subtitle={`${filteredAndSortedRisks.length} matching`}
            className="lg:col-span-2"
            bodyClassName="p-0"
          >
            {filteredAndSortedRisks.length === 0 ? (
              <EmptyState
                icon={<SearchX className="h-5 w-5" strokeWidth={1.8} />}
                title="No matching risks"
                hint="Try broadening the filters or clearing the search query."
                className="py-10"
              />
            ) : (
              <div className="h-[64vh] space-y-2 overflow-y-auto p-3">
                {filteredAndSortedRisks.map(risk => {
                  const isSelected = selectedRisk?.id === risk.id;
                  const isChecked = selectedIds.has(risk.id);
                  const triaged = triageStatus[risk.id];

                  return (
                    <div
                      key={risk.id}
                      onClick={() => {
                        sound.play('click');
                        onSelectRisk(risk);
                      }}
                      role="button"
                      tabIndex={0}
                      className={cn(
                        'w-full rounded-xl border p-3 text-left transition-all duration-150 cursor-pointer',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/60',
                        isSelected
                          ? 'border-cyan-500/40 bg-cyan-500/5'
                          : 'border-slate-700/40 bg-sentinel-850/40 hover:border-slate-600 hover:bg-slate-700/20'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={e => toggleSelectRisk(risk.id, e)}
                            className="text-slate-500 hover:text-slate-300"
                          >
                            {isChecked ? <CheckSquare size={14} className="text-cyan-400" /> : <Square size={14} />}
                          </button>
                          <SeverityBadge severity={risk.severity} />
                          {triaged && (
                            <span
                              className={cn(
                                'text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded',
                                triaged === 'ACKNOWLEDGED'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-amber-500/20 text-amber-300'
                              )}
                            >
                              {triaged}
                            </span>
                          )}
                        </div>
                        <ChevronRight
                          className={cn(
                            'h-4 w-4 shrink-0 transition-colors duration-150',
                            isSelected ? 'text-cyan-400' : 'text-slate-600'
                          )}
                          strokeWidth={1.8}
                        />
                      </div>
                      <p
                        className={cn(
                          'mt-2 text-[12.5px] font-medium leading-5',
                          isSelected ? 'text-cyan-100' : 'text-slate-200'
                        )}
                      >
                        {risk.title}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="flex items-center gap-1 text-[10.5px] text-slate-500">
                          <Clock className="h-3 w-3" strokeWidth={1.8} />
                          {relativeTime(risk.lastUpdated)}
                        </span>
                        <ConfidenceMeter value={risk.confidence} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Detail */}
          {selectedRisk ? (
            <Card
              title="Risk detail"
              subtitle={selectedRisk.id}
              className="lg:col-span-3"
              headerActions={
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleTriageAction(selectedRisk.id, 'ACKNOWLEDGED')}
                  >
                    <Check className="h-3 w-3 mr-1 text-emerald-400" />
                    {triageStatus[selectedRisk.id] === 'ACKNOWLEDGED' ? 'Acknowledged' : 'Acknowledge'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleTriageAction(selectedRisk.id, 'SNOOZED')}
                  >
                    <BellOff className="h-3 w-3 mr-1 text-amber-400" />
                    {triageStatus[selectedRisk.id] === 'SNOOZED' ? 'Snoozed' : 'Snooze'}
                  </Button>
                </div>
              }
            >
              <div className="space-y-4">
                {/* Header & Badges */}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={selectedRisk.severity} classification={selectedRisk.classification} />
                    <Badge tone="slate">{CATEGORY_LABELS[selectedRisk.category]}</Badge>
                    {triageStatus[selectedRisk.id] && (
                      <Badge tone={triageStatus[selectedRisk.id] === 'ACKNOWLEDGED' ? 'emerald' : 'amber'}>
                        Status: {triageStatus[selectedRisk.id]}
                      </Badge>
                    )}
                  </div>
                  <h3 className="mt-2 text-[15px] font-semibold leading-6 text-slate-50">{selectedRisk.title}</h3>
                  <p className="mt-1 text-[12px] leading-5 text-slate-400">{selectedRisk.description}</p>
                </div>

                {/* Sub-Tabs: Overview, Evidence, Mitigation */}
                <div className="inline-flex rounded-lg border border-white/[0.08] bg-sentinel-900/60 p-0.5">
                  {(
                    [
                      { key: 'OVERVIEW' as const, label: 'Overview' },
                      { key: 'EVIDENCE' as const, label: `Evidence (${selectedRisk.evidence.length})` },
                      { key: 'MITIGATION' as const, label: 'Mitigation' },
                    ]
                  ).map(t => (
                    <button
                      key={t.key}
                      onClick={() => {
                        sound.play('tab');
                        setDetailTab(t.key);
                      }}
                      className={cn(
                        'rounded-md px-3 py-1 text-[11.5px] font-medium transition-colors',
                        detailTab === t.key
                          ? 'bg-white/[0.08] text-slate-100 font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {detailTab === 'OVERVIEW' && (
                  <div className="space-y-4">
                    {/* Meta grid */}
                    <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-700/40 bg-slate-900/40 p-3 sm:grid-cols-2">
                      <div>
                        <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                          Affected Components
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {selectedRisk.affectedComponents.length ? (
                            selectedRisk.affectedComponents.map(c => <EnvKey key={c}>{c}</EnvKey>)
                          ) : (
                            <span className="text-xs text-slate-500">Release-wide scope</span>
                          )}
                        </div>
                      </div>
                      <div>
                        <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                          Responsible Parties
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {selectedRisk.responsibleParties.length ? (
                            selectedRisk.responsibleParties.map(p => (
                              <Badge key={p} tone="slate">
                                <User className="h-3 w-3" strokeWidth={1.8} />
                                {p}
                              </Badge>
                            ))
                          ) : (
                            <Badge tone="amber">Unassigned</Badge>
                          )}
                        </div>
                      </div>
                      <div>
                        <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                          Confidence
                        </p>
                        <ConfidenceMeter value={selectedRisk.confidence} className="mt-1.5" />
                      </div>
                      <div>
                        <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                          Last Updated
                        </p>
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-300">
                          <Clock className="h-3 w-3 text-slate-500" strokeWidth={1.8} />
                          {relativeTime(selectedRisk.lastUpdated)}
                        </p>
                      </div>
                    </div>

                    {/* Related issues */}
                    {selectedRisk.relatedIssueKeys.length > 0 && (
                      <div>
                        <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                          Related Jira Issues
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {selectedRisk.relatedIssueKeys.map(k => (
                            <EnvKey key={k}>{k}</EnvKey>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {detailTab === 'EVIDENCE' && (
                  <div className="space-y-2">
                    {selectedRisk.evidence.map((ev, i) => (
                      <div key={ev.id ?? i} className="rounded-lg border border-slate-700/40 bg-slate-900/40 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <ProvenanceBadge source={ev.source} />
                          <div className="flex items-center gap-2">
                            {ev.verified && (
                              <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                                Verified
                              </span>
                            )}
                            {ev.url && (
                              <a
                                href={ev.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open source: ${ev.title}`}
                                className="flex items-center gap-1 text-[11px] font-medium text-cyan-400 transition-colors duration-150 hover:text-cyan-300"
                              >
                                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.8} />
                                Open
                              </a>
                            )}
                          </div>
                        </div>
                        <p className="mt-2 text-[13px] font-medium text-slate-200">{ev.title}</p>
                        <p className="mt-1 font-mono text-[11px] leading-relaxed text-slate-400">{ev.snippet}</p>
                      </div>
                    ))}
                  </div>
                )}

                {detailTab === 'MITIGATION' && (
                  <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 space-y-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-amber-400">
                      Recommended Mitigation Workflow
                    </p>
                    <p className="text-[13px] leading-relaxed text-slate-300">
                      {selectedRisk.recommendedMitigation}
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        sound.play('dispatch');
                        onMitigate(selectedRisk);
                      }}
                    >
                      Stage Mitigation Action
                      <ArrowRight className="h-4 w-4 ml-1" strokeWidth={1.8} />
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ) : (
            <Card title="Risk detail" className="lg:col-span-3">
              <EmptyState
                icon={<SearchX className="h-5 w-5" strokeWidth={1.8} />}
                title="Select a risk to inspect"
                hint="Choose an item from the register to view its evidence chain, ownership, and recommended mitigation."
                className="py-16"
              />
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default RiskExplorer;
