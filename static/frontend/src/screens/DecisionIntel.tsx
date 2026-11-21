import React, { useState, useMemo } from 'react';
import {
  ScrollText,
  Search,
  Landmark,
  TriangleAlert,
  CheckSquare,
  ExternalLink,
  FileText,
  ShieldCheck,
  Split,
  GitPullRequest,
  Sparkles,
  ArrowRight,
  X,
  Copy,
  Check,
} from 'lucide-react';
import {
  cn,
  Card,
  PageHeader,
  StatTile,
  Badge,
  Chip,
  Button,
  IconButton,
  SearchInput,
  Select,
  EmptyState,
  EnvKey,
  type BadgeTone,
} from '../components/ui';
import { ArchitectureDecision, RecommendedAction } from '../types';
import { sound } from '../utils/sound';

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */
export interface DecisionIntelProps {
  decisions: ArchitectureDecision[];
  onStageAction?: (action: RecommendedAction) => void;
  onShowToast?: (title: string, message?: string, type?: 'success' | 'info' | 'warn' | 'error') => void;
}

const STATUS_TONES: Record<ArchitectureDecision['status'], BadgeTone> = {
  ACCEPTED: 'emerald',
  PROPOSED: 'amber',
  DEPRECATED: 'slate',
  SUPERSEDED: 'slate',
};

const formatDate = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */
export const DecisionIntel: React.FC<DecisionIntelProps> = ({
  decisions,
  onStageAction,
  onShowToast,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [conflictsOnly, setConflictsOnly] = useState(false);
  const [inspectConflictAdr, setInspectConflictAdr] = useState<ArchitectureDecision | null>(null);

  const acceptedCount = useMemo(
    () => decisions.filter(d => d.status === 'ACCEPTED').length,
    [decisions]
  );
  const conflictCount = useMemo(
    () => decisions.filter(d => (d.violatingIssues?.length ?? 0) > 0).length,
    [decisions]
  );
  const governedComponentCount = useMemo(
    () => new Set(decisions.flatMap(d => d.governedComponents)).size,
    [decisions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return decisions.filter(d => {
      const matchesSearch =
        q.length === 0 ||
        d.key.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || d.status === statusFilter;
      const matchesConflicts = !conflictsOnly || (d.violatingIssues?.length ?? 0) > 0;
      return matchesSearch && matchesStatus && matchesConflicts;
    });
  }, [decisions, search, statusFilter, conflictsOnly]);

  return (
    <div className="w-full space-y-5">
      <PageHeader
        title="Decision intelligence"
        description="Architecture decision records ingested from Confluence with live governance conflict detection."
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Total Records"
          value={decisions.length}
          icon={<FileText className="h-4 w-4" strokeWidth={1.8} />}
          sub="ADR corpus indexed"
        />
        <StatTile
          label="Accepted"
          value={acceptedCount}
          tone="success"
          icon={<ShieldCheck className="h-4 w-4" strokeWidth={1.8} />}
          sub="Standing policy"
        />
        <StatTile
          label="Active Conflicts"
          value={conflictCount}
          tone={conflictCount > 0 ? 'critical' : 'default'}
          icon={<TriangleAlert className="h-4 w-4" strokeWidth={1.8} />}
          sub={conflictCount > 0 ? 'Violations in-flight' : 'No live violations'}
        />
        <StatTile
          label="Governed Components"
          value={governedComponentCount}
          tone="accent"
          icon={<Landmark className="h-4 w-4" strokeWidth={1.8} />}
          sub="Unique across records"
        />
      </div>

      {/* Toolbar */}
      <Card bodyClassName="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            icon={<Search className="h-4 w-4" strokeWidth={1.8} />}
            placeholder="Search by key, title, or summary…"
            className="min-w-[220px] flex-1"
          />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'ALL', label: 'All Statuses' },
              { value: 'ACCEPTED', label: 'Accepted' },
              { value: 'PROPOSED', label: 'Proposed' },
              { value: 'DEPRECATED', label: 'Deprecated' },
              { value: 'SUPERSEDED', label: 'Superseded' },
            ]}
          />
          <Chip
            active={conflictsOnly}
            onClick={() => setConflictsOnly(v => !v)}
            count={conflictCount}
          >
            <TriangleAlert className="h-3.5 w-3.5 text-rose-400" strokeWidth={1.8} />
            Conflicts only
          </Chip>
          <span className="ml-auto text-xs tabular-nums text-slate-500">
            Showing {filtered.length} of {decisions.length}
          </span>
        </div>
      </Card>

      {/* Records grid */}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ScrollText className="h-6 w-6" strokeWidth={1.8} />}
            title="No decision records match"
            hint="Adjust the search, status filter, or conflicts toggle to see more records."
            action={{
              label: 'Reset filters',
              onClick: () => {
                setSearch('');
                setStatusFilter('ALL');
                setConflictsOnly(false);
              },
            }}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map(decision => {
            const hasConflicts = (decision.violatingIssues?.length ?? 0) > 0;
            return (
              <Card
                key={decision.id}
                className={cn(hasConflicts && 'border-rose-500/30')}
                bodyClassName="flex flex-col gap-4"
              >
                {/* Header row */}
                <div className="flex items-center gap-2">
                  <EnvKey className="text-slate-200">{decision.key}</EnvKey>
                  <Badge tone={STATUS_TONES[decision.status] ?? 'slate'} className="uppercase tracking-[0.08em]">
                    {decision.status}
                  </Badge>
                  <span className="ml-auto text-[11px] tabular-nums text-slate-500">
                    Updated {formatDate(decision.lastUpdated)}
                  </span>
                  {decision.url && (
                    <a
                      href={decision.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${decision.key} in Confluence`}
                      title="Open record in Confluence"
                      className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-700/30 hover:text-violet-300"
                    >
                      <ExternalLink className="h-4 w-4" strokeWidth={1.8} />
                    </a>
                  )}
                </div>

                {/* Title & summary */}
                <div className="space-y-1.5">
                  <h3 className="text-[13px] font-semibold leading-5 text-slate-100">
                    {decision.title}
                  </h3>
                  <p className="text-[12px] leading-5 text-slate-400">{decision.summary}</p>
                </div>

                {/* Governed components */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                    Governs
                  </span>
                  {decision.governedComponents.map(comp => (
                    <EnvKey key={comp}>{comp}</EnvKey>
                  ))}
                </div>

                {/* Mandated requirements */}
                {decision.requirements.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                      Mandated Requirements
                    </span>
                    <ul className="space-y-1.5">
                      {decision.requirements.map((req, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckSquare
                            className="mt-px h-3.5 w-3.5 shrink-0 text-slate-500"
                            strokeWidth={1.8}
                          />
                          <span className="text-xs leading-relaxed text-slate-400">{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Violation panel */}
                {hasConflicts && (
                  <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <TriangleAlert
                          className="h-4 w-4 shrink-0 text-rose-400"
                          strokeWidth={1.8}
                        />
                        <span className="text-xs font-semibold text-rose-300">
                          Active Policy Drift Detected
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          sound.play('tab');
                          setInspectConflictAdr(decision);
                        }}
                      >
                        <Split className="h-3 w-3 mr-1 text-cyan-400" />
                        Inspect Diff
                      </Button>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>Violating Entity:</span>
                      <span className="flex flex-wrap gap-1.5">
                        {decision.violatingIssues!.map(issueKey => (
                          <EnvKey
                            key={issueKey}
                            className="bg-rose-500/20 font-semibold text-rose-300"
                          >
                            {issueKey}
                          </EnvKey>
                        ))}
                      </span>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Governance Conflict Diff Inspector Modal */}
      {inspectConflictAdr && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="diff-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setInspectConflictAdr(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-700/60 bg-sentinel-900 p-6 shadow-2xl space-y-5"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-rose-500/10 p-2.5 text-rose-400 border border-rose-500/30">
                  <Split className="h-6 w-6" />
                </div>
                <div>
                  <h3 id="diff-title" className="text-base font-bold text-slate-100">
                    ADR Governance Conflict Diff: {inspectConflictAdr.key}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Side-by-side policy specification against in-flight pull request code
                  </p>
                </div>
              </div>
              <IconButton
                icon={<X className="h-4 w-4" />}
                label="Close"
                onClick={() => setInspectConflictAdr(null)}
              />
            </div>

            {/* Split Comparison Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Column: Confluence ADR Mandate */}
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    <span className="text-xs font-bold font-mono text-emerald-300">
                      Confluence ADR Policy ({inspectConflictAdr.key})
                    </span>
                  </div>
                  <Badge tone="emerald">CANONICAL</Badge>
                </div>

                <div className="space-y-1.5 text-xs">
                  <h4 className="font-semibold text-slate-200">{inspectConflictAdr.title}</h4>
                  <p className="text-slate-400 leading-relaxed">{inspectConflictAdr.summary}</p>
                </div>

                <div className="pt-2 border-t border-emerald-500/20 space-y-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                    Enforced Requirements
                  </span>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {inspectConflictAdr.requirements.map((req, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Right Column: Violating Implementation */}
              <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TriangleAlert className="h-4 w-4 text-rose-400" />
                    <span className="text-xs font-bold font-mono text-rose-300">
                      Violating Implementation
                    </span>
                  </div>
                  <Badge tone="rose">DRIFT DETECTED</Badge>
                </div>

                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">Jira Ticket:</span>
                    <span className="font-mono text-rose-300 font-semibold">
                      {(inspectConflictAdr.violatingIssues || ['PAY-209']).join(', ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">Branch:</span>
                    <span className="font-mono text-slate-300">feat/stripe-v3-webhooks</span>
                  </div>
                </div>

                {/* Code Diff Box */}
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] space-y-1 overflow-x-auto">
                  <div className="text-slate-500">// atlas-auth-service/handlers/oauth.ts</div>
                  <div className="text-rose-400 bg-rose-500/10 px-1 py-0.5 rounded">
                    - const token = await authClient.grantBearerToken(&#123; secret &#125;);
                  </div>
                  <div className="text-emerald-400 bg-emerald-500/10 px-1 py-0.5 rounded">
                    + const token = await authClient.exchangePkce(&#123; codeVerifier &#125;);
                  </div>
                  <div className="text-slate-400 pt-1 text-[10px]">
                    Violation: Hardcoded Bearer bypass violates Section 4.2 OAuth PKCE mandate.
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  sound.play('click');
                  navigator.clipboard.writeText(
                    `ADR Conflict Report: ${inspectConflictAdr.key} violated by ${(inspectConflictAdr.violatingIssues || []).join(', ')}`
                  );
                  onShowToast?.('Conflict Copied', 'ADR drift details copied to clipboard', 'info');
                }}
              >
                <Copy className="h-3.5 w-3.5 mr-1" />
                Copy Diff Report
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setInspectConflictAdr(null)}
                >
                  Dismiss
                </Button>
                {onStageAction && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      sound.play('dispatch');
                      onStageAction({
                        id: `act-adr-${Date.now()}`,
                        title: `Remediate ${inspectConflictAdr.key} Governance Drift in ${(inspectConflictAdr.violatingIssues || ['PR-42'])[0]}`,
                        actionType: 'REQUEST_REVIEW',
                        targetEntityKey: inspectConflictAdr.key,
                        targetEntityType: 'DECISION',
                        description: `Refactor authorization handshake to comply with ${inspectConflictAdr.key} PKCE standard before release deployment.`,
                        reason: `Automated ADR conformance enforcement for ${(inspectConflictAdr.violatingIssues || []).join(', ')}`,
                        supportingEvidence: inspectConflictAdr.summary,
                        payload: { adrKey: inspectConflictAdr.key, priority: 'High' },
                        status: 'PROPOSED',
                      });
                      setInspectConflictAdr(null);
                      onShowToast?.(
                        'Remediation Action Staged',
                        `Staged policy remediation for ${inspectConflictAdr.key}. Review in Action Center.`,
                        'success'
                      );
                    }}
                  >
                    <Sparkles className="h-3.5 w-3.5 mr-1" />
                    Stage Remediation Action
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
