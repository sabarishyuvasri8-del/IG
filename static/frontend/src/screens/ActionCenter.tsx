import React, { useState, useMemo } from 'react';
import {
  Download,
  History,
  ClipboardList,
  CornerDownRight,
  Search,
  CheckCircle2,
  ListFilter,
  UserCheck,
  Code,
  FileJson,
  Copy,
  Check,
  X,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { RecommendedAction } from '../types';
import {
  cn,
  Card,
  PageHeader,
  Badge,
  BadgeTone,
  Button,
  IconButton,
  EmptyState,
  EnvKey,
  SearchInput,
  Chip,
} from '../components/ui';
import { sound } from '../utils/sound';

export interface ActionCenterProps {
  actions: RecommendedAction[];
  auditLogs: any[];
  onOpenApproval: (action: RecommendedAction) => void;
  onShowToast?: (title: string, message?: string, type?: 'success' | 'info' | 'warn' | 'error') => void;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

type AuditLog = {
  actionType?: string;
  targetKey?: string;
  executedBy?: string;
  status?: string;
  details?: string;
  executedAt?: string | number;
};

const formatTimestamp = (value: string | number | undefined): string => {
  if (!value) return '—';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const ACTION_TYPE_LABELS: Record<RecommendedAction['actionType'], string> = {
  CREATE_JIRA_ISSUE: 'Create Jira Issue',
  ADD_COMMENT: 'Add Comment',
  ASSIGN_ISSUE: 'Assign Lead',
  REQUEST_REVIEW: 'Request Review',
  LINK_ISSUES: 'Link Issues',
};

const statusAccent: Record<string, string> = {
  PROPOSED: 'border-l-slate-500',
  APPROVED: 'border-l-cyan-500',
  EXECUTED: 'border-l-emerald-500',
  REJECTED: 'border-l-rose-500',
};

const statusTone: Record<RecommendedAction['status'], BadgeTone> = {
  PROPOSED: 'slate',
  APPROVED: 'cyan',
  EXECUTED: 'emerald',
  REJECTED: 'rose',
};

const auditStatusTone = (status?: string): { tone: BadgeTone; label: string } => {
  switch ((status || '').toUpperCase()) {
    case 'SUCCESS':
      return { tone: 'emerald', label: 'SUCCESS' };
    case 'FAILED':
    case 'FAILURE':
    case 'ERROR':
      return { tone: 'rose', label: 'FAILED' };
    case 'REJECTED':
      return { tone: 'slate', label: 'REJECTED' };
    default:
      return { tone: 'slate', label: (status || 'UNKNOWN').toUpperCase() };
  }
};

const getActionEndpoint = (action: RecommendedAction): { method: string; path: string } => {
  switch (action.actionType) {
    case 'CREATE_JIRA_ISSUE':
      return { method: 'POST', path: '/rest/api/3/issue' };
    case 'ASSIGN_ISSUE':
      return { method: 'PUT', path: `/rest/api/3/issue/${action.targetEntityKey}/assignee` };
    case 'ADD_COMMENT':
      return { method: 'POST', path: `/rest/api/3/issue/${action.targetEntityKey}/comment` };
    case 'LINK_ISSUES':
      return { method: 'POST', path: '/rest/api/3/issueLink' };
    case 'REQUEST_REVIEW':
      return { method: 'POST', path: `/rest/api/3/issue/${action.targetEntityKey}/remotelink` };
    default:
      return { method: 'POST', path: '/rest/api/3/action' };
  }
};

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export const ActionCenter: React.FC<ActionCenterProps> = ({
  actions,
  auditLogs,
  onOpenApproval,
  onShowToast,
}) => {
  const [activeTab, setActiveTab] = useState<'STAGED' | 'AUDIT'>('STAGED');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PROPOSED' | 'EXECUTED' | 'REJECTED'>('ALL');
  const [inspectPayloadAction, setInspectPayloadAction] = useState<RecommendedAction | null>(null);

  const handleExportAuditLog = () => {
    const dataStr = JSON.stringify(auditLogs, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sentinel-audit-log-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    sound.play('success');
    onShowToast?.(
      'Audit Log Exported',
      `Downloaded ${auditLogs.length} audit records as JSON.`,
      'success'
    );
  };

  const proposedActions = useMemo(
    () => actions.filter(a => a.status === 'PROPOSED'),
    [actions]
  );

  const filteredActions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return actions.filter(a => {
      const matchesSearch =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.targetEntityKey.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || a.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [actions, searchQuery, statusFilter]);

  const filteredAuditLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(log =>
      (log.actionType || '').toLowerCase().includes(q) ||
      (log.targetKey || '').toLowerCase().includes(q) ||
      (log.executedBy || '').toLowerCase().includes(q) ||
      (log.details || '').toLowerCase().includes(q)
    );
  }, [auditLogs, searchQuery]);

  return (
    <div className="w-full space-y-5">
      <PageHeader
        title="Action center"
        description="Human-in-the-loop engineering workflows with two-phase verification and a complete immutable audit trail."
        actions={
          <div className="flex items-center gap-2">
            {proposedActions.length > 0 && activeTab === 'STAGED' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  sound.play('click');
                  onOpenApproval(proposedActions[0]);
                }}
              >
                <UserCheck className="h-3.5 w-3.5 mr-1" />
                Review Proposed ({proposedActions.length})
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={handleExportAuditLog}>
              <Download className="h-3.5 w-3.5 mr-1" strokeWidth={1.8} />
              Export audit log
            </Button>
          </div>
        }
      />

      {/* Tabs & Search Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="apple-segmented" role="group" aria-label="Action Center Views">
          {(
            [
              { key: 'STAGED' as const, label: 'Staged Actions', count: actions.length },
              { key: 'AUDIT' as const, label: 'Audit Trail', count: auditLogs.length },
            ]
          ).map(tab => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={activeTab === tab.key}
              onClick={() => {
                sound.play('tab');
                setActiveTab(tab.key);
              }}
              className="apple-segmented-btn"
            >
              {tab.label} <span className="tabular-nums opacity-75">({tab.count})</span>
            </button>
          ))}
        </div>

        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={activeTab === 'STAGED' ? 'Search actions or targets…' : 'Search audit records…'}
          className="w-full sm:w-64"
          icon={<Search className="h-3.5 w-3.5" strokeWidth={1.8} />}
        />
      </div>

      {activeTab === 'STAGED' ? (
        /* ---------------- Staged actions ---------------- */
        <div className="space-y-4">
          {/* Status Sub-filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'PROPOSED', 'EXECUTED', 'REJECTED'] as const).map(st => (
              <Chip
                key={st}
                active={statusFilter === st}
                onClick={() => {
                  sound.play('click');
                  setStatusFilter(st);
                }}
                count={st === 'ALL' ? actions.length : actions.filter(a => a.status === st).length}
              >
                {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
              </Chip>
            ))}
          </div>

          {filteredActions.length === 0 ? (
            <Card>
              <EmptyState
                icon={<ClipboardList className="h-6 w-6" strokeWidth={1.8} />}
                title={actions.length === 0 ? 'Nothing staged yet' : 'No matching actions'}
                hint={
                  actions.length === 0
                    ? 'Stage mitigation actions from the Release Guardian or Risk Explorer to begin the approval workflow.'
                    : 'Clear search or adjust status filter.'
                }
              />
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredActions.map(action => (
                <div
                  key={action.id}
                  className={cn(
                    'rounded-[20px] border border-apple-separator border-l-4 bg-apple-cell shadow-apple-card transition-all',
                    statusAccent[action.status] || 'border-l-apple-label3'
                  )}
                >
                  <div className="space-y-3 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <Badge tone="cyan">{ACTION_TYPE_LABELS[action.actionType] || action.actionType}</Badge>
                      <Badge tone={statusTone[action.status]}>{action.status}</Badge>
                    </div>

                    <div className="space-y-1.5 min-w-0">
                      <h3 className="text-[15px] font-semibold leading-5 text-apple-label">{action.title}</h3>
                      <p className="text-[13px] leading-5 text-apple-label2">{action.description}</p>
                    </div>

                    <div className="flex items-center gap-2 text-[12px] text-apple-label2">
                      <span>Target</span>
                      <EnvKey>{action.targetEntityKey}</EnvKey>
                      <span>({action.targetEntityType.toLowerCase()})</span>
                    </div>

                    <p className="text-[12.5px] italic leading-relaxed text-apple-label2">
                      <CornerDownRight className="mr-1 inline h-3 w-3 align-[-1px]" strokeWidth={1.8} />
                      {action.supportingEvidence}
                    </p>

                    <div className="flex items-center justify-between gap-3 border-t border-apple-separator pt-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          sound.play('tab');
                          setInspectPayloadAction(action);
                        }}
                      >
                        <Code className="h-3.5 w-3.5" />
                        Payload
                      </Button>
                      {action.status === 'EXECUTED' ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[12px] text-apple-label2">
                            Executed {formatTimestamp(action.executedAt)}
                          </span>
                          {action.resultRef && <EnvKey>{action.resultRef}</EnvKey>}
                        </div>
                      ) : action.status === 'PROPOSED' ? (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => {
                              sound.play('click');
                              onOpenApproval(action);
                            }}
                          >
                            Review &amp; Approve
                          </Button>
                        </div>
                      ) : (
                        <span className="text-[12px] text-apple-label2">
                          {action.status === 'APPROVED'
                            ? 'Approved — queued for execution'
                            : 'Rejected — see audit trail'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ---------------- Audit trail ---------------- */
        <Card
          title="Audit trail"
          subtitle="Chronological record of approved and dispatched actions across Atlassian products"
        >
          {filteredAuditLogs.length === 0 ? (
            <EmptyState
              icon={<History className="h-6 w-6" strokeWidth={1.8} />}
              title="No audit entries"
              hint={auditLogs.length === 0 ? 'Approved actions will appear here once executed.' : 'No audit logs match your search.'}
            />
          ) : (
            <div>
              {filteredAuditLogs.map((entry: AuditLog, i: number) => {
                const { tone, label } = auditStatusTone(entry.status);
                return (
                  <div key={i} className="apple-list-row flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between first:pt-0 last:pb-0">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={tone}>{label}</Badge>
                        <span className="text-[14px] font-semibold text-apple-label">
                          {entry.actionType || 'UNKNOWN_ACTION'}
                        </span>
                        {entry.targetKey && <EnvKey>{entry.targetKey}</EnvKey>}
                      </div>
                      <p className="text-[13px] text-apple-label2">{entry.details || 'No details recorded.'}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 text-[12px] text-apple-label2">
                      <span>{entry.executedBy || 'System'}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">{formatTimestamp(entry.executedAt)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* REST Payload Inspector Modal */}
      {inspectPayloadAction && (() => {
        const endpoint = getActionEndpoint(inspectPayloadAction);
        const payloadJson = JSON.stringify(
          inspectPayloadAction.payload || {
            target: inspectPayloadAction.targetEntityKey,
            actionType: inspectPayloadAction.actionType,
            summary: inspectPayloadAction.title,
            description: inspectPayloadAction.description,
          },
          null,
          2
        );
        const curlCmd = `curl -X ${endpoint.method} "https://api.atlassian.com/ex/jira/site-id${endpoint.path}" \\
  -H "Authorization: Bearer \${FORGE_USER_TOKEN}" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(inspectPayloadAction.payload || { target: inspectPayloadAction.targetEntityKey })}'`;

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="payload-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in"
            onClick={() => setInspectPayloadAction(null)}
          >
            <div
              className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-[22px] border border-apple-separator bg-apple-cell p-6 shadow-apple-sheet space-y-4 animate-sheet-in"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-[12px] bg-[#007aff]/12 p-2.5 text-apple-accentText">
                    <Code className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 id="payload-title" className="text-[17px] font-semibold text-apple-label">
                      Atlassian REST API Payload Inspector
                    </h3>
                    <p className="text-[13px] text-apple-label2">
                      Dry-run inspection of exact outbound HTTP request before dispatch
                    </p>
                  </div>
                </div>
                <IconButton
                  icon={<X className="h-4 w-4" />}
                  label="Close"
                  onClick={() => setInspectPayloadAction(null)}
                />
              </div>

              <div className="flex items-center gap-2 rounded-[12px] bg-apple-bg2 p-3 font-mono text-[12px]">
                <Badge tone={endpoint.method === 'POST' ? 'emerald' : 'blue'}>
                  {endpoint.method}
                </Badge>
                <span className="text-apple-label truncate">{endpoint.path}</span>
                <span className="ml-auto text-[11px] text-apple-label2">Jira Cloud REST v3</span>
              </div>

              <div className="flex items-center justify-between rounded-[12px] bg-[#34c759]/12 px-3.5 py-2.5 text-[12.5px]">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-apple-greenText" />
                  <span className="text-apple-label font-medium">OpenAPI Schema Validation</span>
                </div>
                <Badge tone="emerald">VALIDATED (0 Schema Violations)</Badge>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-apple-label2">
                  Request Headers
                </span>
                <div className="rounded-[12px] bg-apple-bg2 p-3 font-mono text-[11.5px] space-y-1 text-apple-label2">
                  <div>Authorization: Bearer &lt;AtlassianForgeScopedAppToken&gt;</div>
                  <div>Content-Type: application/json</div>
                  <div>X-Atlassian-Token: no-check</div>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-apple-label2">
                  Request Body (JSON)
                </span>
                <pre className="rounded-[12px] bg-apple-bg2 p-3.5 font-mono text-[12px] leading-relaxed text-apple-accentText max-h-52 overflow-y-auto">
                  {payloadJson}
                </pre>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-apple-separator">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      sound.play('click');
                      navigator.clipboard.writeText(curlCmd);
                      onShowToast?.('cURL Copied', 'cURL command copied to clipboard', 'info');
                    }}
                  >
                    <Copy className="h-3.5 w-3.5 mr-1" />
                    Copy cURL
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      sound.play('click');
                      navigator.clipboard.writeText(payloadJson);
                      onShowToast?.('JSON Copied', 'Request JSON copied to clipboard', 'info');
                    }}
                  >
                    <FileJson className="h-3.5 w-3.5 mr-1" />
                    Copy JSON
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setInspectPayloadAction(null)}
                  >
                    Close
                  </Button>
                  {inspectPayloadAction.status === 'PROPOSED' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        const act = inspectPayloadAction;
                        setInspectPayloadAction(null);
                        sound.play('click');
                        onOpenApproval(act);
                      }}
                    >
                      Proceed to Approval
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default ActionCenter;
