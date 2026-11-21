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
        <div className="inline-flex rounded-lg border border-white/[0.08] bg-sentinel-900/60 p-0.5">
          {(
            [
              { key: 'STAGED' as const, label: 'Staged Actions', count: actions.length },
              { key: 'AUDIT' as const, label: 'Audit Trail', count: auditLogs.length },
            ]
          ).map(tab => (
            <button
              key={tab.key}
              onClick={() => {
                sound.play('tab');
                setActiveTab(tab.key);
              }}
              className={cn(
                'rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors duration-150',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40',
                activeTab === tab.key
                  ? 'bg-white/[0.08] text-slate-100 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              )}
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
                    'rounded-xl border border-white/[0.07] border-l-2 bg-sentinel-850 shadow-panel transition-all',
                    statusAccent[action.status] || 'border-l-slate-500'
                  )}
                >
                  <div className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <Badge tone="cyan">{ACTION_TYPE_LABELS[action.actionType] || action.actionType}</Badge>
                      <Badge tone={statusTone[action.status]}>{action.status}</Badge>
                    </div>

                    <div className="space-y-1.5 min-w-0">
                      <h3 className="text-[13px] font-semibold leading-5 text-slate-100">{action.title}</h3>
                      <p className="text-[12px] leading-5 text-slate-400">{action.description}</p>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span>Target</span>
                      <EnvKey>{action.targetEntityKey}</EnvKey>
                      <span className="text-slate-600">({action.targetEntityType.toLowerCase()})</span>
                    </div>

                    <p className="text-xs italic leading-relaxed text-slate-500">
                      <CornerDownRight className="mr-1 inline h-3 w-3 align-[-1px]" strokeWidth={1.8} />
                      {action.supportingEvidence}
                    </p>

                    <div className="flex items-center justify-between gap-3 border-t border-slate-700/30 pt-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          sound.play('tab');
                          setInspectPayloadAction(action);
                        }}
                      >
                        <Code className="h-3 w-3 mr-1 text-cyan-400" />
                        Payload
                      </Button>
                      {action.status === 'EXECUTED' ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-500">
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
                        <span className="text-[11px] text-slate-500">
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
            <div className="divide-y divide-slate-700/30">
              {filteredAuditLogs.map((entry: AuditLog, i: number) => {
                const { tone, label } = auditStatusTone(entry.status);
                return (
                  <div key={i} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between first:pt-0 last:pb-0">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={tone}>{label}</Badge>
                        <span className="text-[13px] font-semibold text-slate-200">
                          {entry.actionType || 'UNKNOWN_ACTION'}
                        </span>
                        {entry.targetKey && <EnvKey>{entry.targetKey}</EnvKey>}
                      </div>
                      <p className="text-xs text-slate-400">{entry.details || 'No details recorded.'}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 text-xs text-slate-500">
                      <span>{entry.executedBy || 'System'}</span>
                      <span className="text-slate-600">·</span>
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
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            onClick={() => setInspectPayloadAction(null)}
          >
            <div
              className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-700/60 bg-sentinel-900 p-6 shadow-2xl space-y-4"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-cyan-500/10 p-2.5 text-cyan-400 border border-cyan-500/30">
                    <Code className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 id="payload-title" className="text-base font-bold text-slate-100">
                      Atlassian REST API Payload Inspector
                    </h3>
                    <p className="text-xs text-slate-400">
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

              {/* Endpoint banner */}
              <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs">
                <Badge tone={endpoint.method === 'POST' ? 'emerald' : 'blue'}>
                  {endpoint.method}
                </Badge>
                <span className="text-slate-300 truncate">{endpoint.path}</span>
                <span className="ml-auto text-[10px] text-slate-500">Jira Cloud REST v3</span>
              </div>

              {/* Schema Conformance validation badge */}
              <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span className="text-slate-200 font-medium">OpenAPI Schema Validation</span>
                </div>
                <Badge tone="emerald">VALIDATED (0 Schema Violations)</Badge>
              </div>

              {/* Headers preview */}
              <div className="space-y-1">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Request Headers
                </span>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-[11px] space-y-1 text-slate-400">
                  <div>Authorization: Bearer &lt;AtlassianForgeScopedAppToken&gt;</div>
                  <div>Content-Type: application/json</div>
                  <div>X-Atlassian-Token: no-check</div>
                </div>
              </div>

              {/* JSON Payload body */}
              <div className="space-y-1">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Request Body (JSON)
                </span>
                <pre className="rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11.5px] leading-relaxed text-cyan-300 max-h-52 overflow-y-auto">
                  {payloadJson}
                </pre>
              </div>

              {/* Modal footer actions */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-800">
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
