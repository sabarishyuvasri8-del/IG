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
          <span className="ml-auto text-[12.5px] tabular-nums text-apple-label2">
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
                className={cn(hasConflicts && 'border-apple-red/40')}
                bodyClassName="flex flex-col gap-4"
              >
                {/* Header row */}
                <div className="flex items-center gap-2">
                  <EnvKey>{decision.key}</EnvKey>
                  <Badge tone={STATUS_TONES[decision.status] ?? 'slate'} className="uppercase tracking-[0.04em]">
                    {decision.status}
                  </Badge>
                  <span className="ml-auto text-[11.5px] tabular-nums text-apple-label2">
                    Updated {formatDate(decision.lastUpdated)}
                  </span>
                  {decision.url && (
                    <a
                      href={decision.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${decision.key} in Confluence`}
                      title="Open record in Confluence"
                      className="rounded-full p-1.5 text-apple-label2 transition-colors hover:bg-apple-fill2 hover:text-apple-accentText"
                    >
                      <ExternalLink className="h-4 w-4" strokeWidth={1.8} />
                    </a>
                  )}
                </div>

                {/* Title & summary */}
                <div className="space-y-1.5">
                  <h3 className="text-[15px] font-semibold leading-5 text-apple-label">
                    {decision.title}
                  </h3>
                  <p className="text-[13px] leading-5 text-apple-label2">{decision.summary}</p>
                </div>

                {/* Governed components */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-apple-label2">
                    Governs
                  </span>
                  {decision.governedComponents.map(comp => (
                    <EnvKey key={comp}>{comp}</EnvKey>
                  ))}
                </div>

                {/* Mandated requirements */}
                {decision.requirements.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-apple-label2">
                      Mandated Requirements
                    </span>
                    <ul className="space-y-1.5">
                      {decision.requirements.map((req, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckSquare
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-apple-accentText"
                            strokeWidth={1.8}
                          />
                          <span className="text-[13px] leading-relaxed text-apple-label2">{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Violation panel */}
                {hasConflicts && (
                  <div className="rounded-[14px] border border-[#ff3b30]/25 bg-[#ff3b30]/10 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <TriangleAlert
                          className="h-4 w-4 shrink-0 text-apple-redText"
                          strokeWidth={1.8}
                        />
                        <span className="text-[13px] font-semibold text-apple-redText">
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
                        <Split className="h-3.5 w-3.5" />
                        Inspect Diff
                      </Button>
                    </div>
                    <div className="flex items-center gap-2 text-[12px] text-apple-label2">
                      <span>Violating Entity:</span>
                      <span className="flex flex-wrap gap-1.5">
                        {decision.violatingIssues!.map(issueKey => (
                          <EnvKey
                            key={issueKey}
                            className="bg-[#ff3b30]/15 font-semibold text-apple-redText"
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in"
          onClick={() => setInspectConflictAdr(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[85vh] overflow-y-auto rounded-[22px] border border-apple-separator bg-apple-cell p-6 shadow-apple-sheet space-y-5 animate-sheet-in"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-[12px] bg-[#ff3b30]/12 p-2.5 text-apple-redText">
                  <Split className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="diff-title" className="text-[17px] font-semibold text-apple-label">
                    ADR Governance Conflict Diff: {inspectConflictAdr.key}
                  </h3>
                  <p className="text-[13px] text-apple-label2">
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
              <div className="rounded-[16px] border border-[#34c759]/25 bg-[#34c759]/8 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-apple-greenText" />
                    <span className="text-[12.5px] font-semibold font-mono text-apple-greenText">
                      Confluence ADR Policy ({inspectConflictAdr.key})
                    </span>
                  </div>
                  <Badge tone="emerald">CANONICAL</Badge>
                </div>

                <div className="space-y-1.5 text-[13px]">
                  <h4 className="font-semibold text-apple-label">{inspectConflictAdr.title}</h4>
                  <p className="text-apple-label2 leading-relaxed">{inspectConflictAdr.summary}</p>
                </div>

                <div className="pt-2 border-t border-apple-separator space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-apple-greenText">
                    Enforced Requirements
                  </span>
                  <ul className="space-y-1 text-[12.5px] text-apple-label">
                    {inspectConflictAdr.requirements.map((req, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <Check className="h-3.5 w-3.5 text-apple-greenText shrink-0 mt-0.5" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-[16px] border border-[#ff3b30]/25 bg-[#ff3b30]/8 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TriangleAlert className="h-4 w-4 text-apple-redText" />
                    <span className="text-[12.5px] font-semibold font-mono text-apple-redText">
                      Violating Implementation
                    </span>
                  </div>
                  <Badge tone="rose">DRIFT DETECTED</Badge>
                </div>

                <div className="space-y-1 text-[13px]">
                  <div className="flex items-center gap-2">
                    <span className="text-apple-label2">Jira Ticket:</span>
                    <span className="font-mono text-apple-redText font-semibold">
                      {(inspectConflictAdr.violatingIssues || ['PAY-209']).join(', ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-apple-label2">Branch:</span>
                    <span className="font-mono text-apple-label">feat/stripe-v3-webhooks</span>
                  </div>
                </div>

                <div className="rounded-[12px] border border-apple-separator bg-apple-bg2 p-3 font-mono text-[11.5px] space-y-1 overflow-x-auto">
                  <div className="text-apple-label2">// atlas-auth-service/handlers/oauth.ts</div>
                  <div className="text-apple-redText bg-[#ff3b30]/12 px-1.5 py-0.5 rounded">
                    - const token = await authClient.grantBearerToken(&#123; secret &#125;);
                  </div>
                  <div className="text-apple-greenText bg-[#34c759]/12 px-1.5 py-0.5 rounded">
                    + const token = await authClient.exchangePkce(&#123; codeVerifier &#125;);
                  </div>
                  <div className="text-apple-label2 pt-1 text-[11px]">
                    Violation: Hardcoded Bearer bypass violates Section 4.2 OAuth PKCE mandate.
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-apple-separator">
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
                <Copy className="h-3.5 w-3.5" />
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
                    <Sparkles className="h-3.5 w-3.5" />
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
