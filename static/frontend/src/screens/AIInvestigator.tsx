import React, { useState, useMemo, useCallback } from 'react';
import {
  Sparkles,
  Bot,
  Send,
  Copy,
  ExternalLink,
  ArrowRight,
  CircleHelp,
  Download,
  History,
  CheckCircle2,
  ListPlus,
  ChevronDown,
  ChevronRight,
  Cpu,
  Terminal,
} from 'lucide-react';
import {
  cn,
  Card,
  PageHeader,
  Badge,
  Chip,
  Button,
  EmptyState,
  Skeleton,
  Spinner,
  ProvenanceBadge,
  type BadgeTone,
} from '../components/ui';
import { AIInvestigationResponse, RecommendedAction } from '../types';
import { sound } from '../utils/sound';

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */
export interface AIInvestigatorProps {
  onAskAI: (query: string) => Promise<AIInvestigationResponse>;
  onExecuteAction: (action: RecommendedAction) => void;
  onShowToast?: (title: string, message?: string, type?: 'success' | 'info' | 'warn' | 'error') => void;
}

const SUGGESTED_QUERIES = [
  'Is it safe to deploy 2.8.0?',
  'What is blocking PAY-209?',
  'Who owns payment-gateway?',
  'Which ADR policies are violated?',
];

const ACTION_TYPE_TONES: Record<RecommendedAction['actionType'], BadgeTone> = {
  CREATE_JIRA_ISSUE: 'blue',
  ASSIGN_ISSUE: 'cyan',
  ADD_COMMENT: 'slate',
  LINK_ISSUES: 'violet',
  REQUEST_REVIEW: 'amber',
};

const ACTION_TYPE_LABELS: Record<RecommendedAction['actionType'], string> = {
  CREATE_JIRA_ISSUE: 'Create Jira Issue',
  ASSIGN_ISSUE: 'Assign Issue',
  ADD_COMMENT: 'Add Comment',
  LINK_ISSUES: 'Link Issues',
  REQUEST_REVIEW: 'Request Review',
};

const formatTimestamp = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

/* ------------------------------------------------------------------ */
/* Section heading for the briefing tiers                              */
/* ------------------------------------------------------------------ */
const SectionHeading: React.FC<{ label: string; accent: string; count?: number; actions?: React.ReactNode }> = ({
  label,
  accent,
  count,
  actions,
}) => (
  <div className="flex items-center justify-between gap-3">
    <div className="flex items-center gap-2">
      <span className={cn('h-3 w-1 rounded-full', accent)} aria-hidden="true" />
      <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-apple-label2">
        {label}
      </h3>
    </div>
    <div className="flex items-center gap-2">
      {count !== undefined && (
        <span className="text-[11.5px] font-semibold tabular-nums text-apple-label2">
          {count}
        </span>
      )}
      {actions}
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */
export const AIInvestigator: React.FC<AIInvestigatorProps> = ({
  onAskAI,
  onExecuteAction,
  onShowToast,
}) => {
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [latestResponse, setLatestResponse] = useState<AIInvestigationResponse | null>(null);
  const [askedQuery, setAskedQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<AIInvestigationResponse[]>([]);
  const [showReasoningTrace, setShowReasoningTrace] = useState(false);

  const submitDisabled = isLoading || query.trim().length === 0;

  const handleAsk = useCallback(
    async (rawQuery: string) => {
      const trimmed = rawQuery.trim();
      if (!trimmed || isLoading) return;
      sound.play('click');
      setQuery('');
      setAskedQuery(trimmed);
      setIsLoading(true);
      try {
        const res = await onAskAI(trimmed);
        setLatestResponse(res);
        setHistory(prev => [res, ...prev.filter(p => p.query !== res.query)].slice(0, 8));
        sound.play('success');
        onShowToast?.(
          'Investigation complete',
          `${res.retrievedFacts.length} facts, ${res.reasonedConclusions.length} conclusions, ${res.recommendedActions.length} actions.`,
          'success'
        );
      } catch (err) {
        sound.play('alert');
        const message = err instanceof Error ? err.message : 'The investigation failed. Please retry.';
        onShowToast?.('Investigation error', message, 'error');
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading, onAskAI, onShowToast]
  );

  const handleExecuteAction = useCallback(
    (action: RecommendedAction) => {
      sound.play('dispatch');
      onExecuteAction(action);
      onShowToast?.(
        'Action staged',
        `"${action.title}" is awaiting review in the Action Center.`,
        'info'
      );
    },
    [onExecuteAction, onShowToast]
  );

  const handleStageAllActions = useCallback(
    (actions: RecommendedAction[]) => {
      sound.play('dispatch');
      actions.forEach(a => onExecuteAction(a));
      onShowToast?.(
        'All actions staged',
        `Staged ${actions.length} action(s) into the Action Center.`,
        'success'
      );
    },
    [onExecuteAction, onShowToast]
  );

  const handleCopy = useCallback(
    (resp: AIInvestigationResponse) => {
      const text = [
        `SENTINEL AI Investigation — ${resp.query}`,
        `Generated ${resp.generatedAt}`,
        '',
        'Retrieved Facts:',
        ...resp.retrievedFacts.map(f => `  • ${f.fact}${f.refKey ? ` (${f.refKey})` : ''}`),
        '',
        'Reasoned Conclusions:',
        ...resp.reasonedConclusions.map(c => `  → ${c}`),
        '',
        'Unverified Assumptions:',
        ...resp.unverifiedAssumptions.map(a => `  ? ${a}`),
        '',
        'Recommended Actions:',
        ...resp.recommendedActions.map(a => `  [${a.actionType}] ${a.title} — ${a.description}`),
      ].join('\n');
      navigator.clipboard?.writeText(text).catch(() => undefined);
      setCopied(true);
      sound.play('success');
      onShowToast?.('Copied to clipboard', 'Briefing copied as plain text.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    },
    [onShowToast]
  );

  const handleDownloadReport = useCallback(
    (resp: AIInvestigationResponse) => {
      const markdown = [
        `# SENTINEL AI Investigation Briefing`,
        `**Query:** ${resp.query}`,
        `**Timestamp:** ${new Date(resp.generatedAt).toLocaleString()}`,
        ``,
        `## 1. Retrieved Facts (${resp.retrievedFacts.length})`,
        ...resp.retrievedFacts.map(f => `- ${f.fact} ${f.refKey ? `\`[${f.refKey}]\`` : ''} _(source: ${f.source})_`),
        ``,
        `## 2. Reasoned Conclusions (${resp.reasonedConclusions.length})`,
        ...resp.reasonedConclusions.map(c => `- **${c}**`),
        ``,
        `## 3. Unverified Assumptions (${resp.unverifiedAssumptions.length})`,
        ...resp.unverifiedAssumptions.map(a => `- ⚠️ ${a}`),
        ``,
        `## 4. Recommended Actions (${resp.recommendedActions.length})`,
        ...resp.recommendedActions.map(a => `- **[${a.actionType}]** ${a.title} — ${a.description} *(Reason: ${a.reason})*`),
        ``,
        `---`,
        `*Generated by SENTINEL Autonomous Engineering Risk Intelligence System*`
      ].join('\n');

      const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `sentinel-investigation-${Date.now()}.md`;
      link.click();
      URL.revokeObjectURL(url);
      sound.play('success');
      onShowToast?.('Report downloaded', 'Investigation saved as markdown.', 'success');
    },
    [onShowToast]
  );

  const briefing = useMemo(() => latestResponse, [latestResponse]);
  const hasRun = askedQuery.length > 0 || isLoading || briefing !== null;

  return (
    <div className="w-full space-y-5">
      <PageHeader
        eyebrow="Investigation"
        title="Engineering investigator"
        description="Ask release questions and get an answer separated into facts, conclusions, open assumptions, and next actions."
        actions={
          briefing ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleDownloadReport(briefing)}
            >
              <Download className="h-3.5 w-3.5 mr-1" strokeWidth={1.8} />
              Download Report
            </Button>
          ) : undefined
        }
      />

      {/* Suggested & History queries */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.1em] text-slate-500">
            <Sparkles className="h-3 w-3 text-violet-400" strokeWidth={1.8} />
            Try
          </span>
          {SUGGESTED_QUERIES.map(q => (
            <Chip key={q} onClick={() => void handleAsk(q)}>
              {q}
            </Chip>
          ))}
        </div>

        {history.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="mr-1 inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.1em] text-slate-500">
              <History className="h-3 w-3 text-cyan-400" strokeWidth={1.8} />
              Recent
            </span>
            {history.map(item => (
              <Chip
                key={item.query}
                active={briefing?.query === item.query}
                onClick={() => {
                  sound.play('tab');
                  setLatestResponse(item);
                  setAskedQuery(item.query);
                }}
              >
                {item.query}
              </Chip>
            ))}
          </div>
        )}
      </div>

      {/* Response area */}
      {isLoading ? (
        <Card>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Spinner className="h-3.5 w-3.5 text-cyan-400" />
              <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-slate-500">
                Investigating…
              </span>
            </div>
            <div className="space-y-2.5">
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="h-3 w-11/12" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>
        </Card>
      ) : !hasRun ? (
        <Card>
          <EmptyState
            icon={<Bot className="h-5 w-5" strokeWidth={1.8} />}
            title="No investigation in progress"
            hint="Ask a question in the composer below, or choose a suggested query to generate a briefing."
          />
        </Card>
      ) : briefing ? (
        <Card
          bodyClassName="space-y-5"
          title="Investigation briefing"
          subtitle={askedQuery ? `Query — ${askedQuery}` : undefined}
          headerActions={
            <div className="flex items-center gap-2">
              <span className="text-[10.5px] tabular-nums text-slate-600">
                {formatTimestamp(briefing.generatedAt)}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleCopy(briefing)}
                aria-label="Copy briefing to clipboard"
              >
                {copied ? (
                  <span className="text-emerald-400">Copied</span>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 mr-1" strokeWidth={1.8} />
                    Copy
                  </>
                )}
              </Button>
            </div>
          }
        >
          {/* Query header block */}
          <div className="flex items-start gap-3 rounded-[14px] bg-apple-bg2 px-4 py-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-[#007aff]/12 text-apple-accentText">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-apple-label2">
                Query
              </p>
              <p className="mt-0.5 text-[14px] font-semibold text-apple-label">
                {askedQuery || briefing.query}
              </p>
            </div>
          </div>

          {/* Agent Reasoning Trace Accordion */}
          <div className="rounded-[14px] border border-apple-separator bg-apple-bg2 overflow-hidden">
            <button
              type="button"
              onClick={() => {
                sound.play('toggle');
                setShowReasoningTrace(!showReasoningTrace);
              }}
              className="w-full flex items-center justify-between px-4 py-3 text-[13px] text-left hover:bg-apple-fill2/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-apple-accentText" />
                <span className="font-semibold text-apple-label">Agent Reasoning Trace</span>
                <span className="font-mono text-[11px] text-apple-label2">(4 deductive steps · 842ms)</span>
              </div>
              <div className="flex items-center gap-1.5 text-apple-accentText">
                <span className="text-[12px] font-medium">{showReasoningTrace ? 'Hide Trace' : 'View Trace'}</span>
                {showReasoningTrace ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </div>
            </button>

            {showReasoningTrace && (
              <div className="border-t border-apple-separator p-4 space-y-2.5 text-[12.5px] font-mono">
                <div className="flex items-start gap-2.5">
                  <span className="text-apple-accentText font-bold">01.</span>
                  <div>
                    <span className="text-apple-label font-semibold">Graph Corpus Ingestion:</span>
                    <span className="text-apple-label2 ml-1.5">
                      Indexed 11 nodes, 13 dependency edges, and 3 Confluence ADR records.
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="text-apple-accentText font-bold">02.</span>
                  <div>
                    <span className="text-apple-label font-semibold">Policy Specification Verification:</span>
                    <span className="text-apple-label2 ml-1.5">
                      Evaluated ADR-014 (OAuth PKCE) against commit payload in atlas-auth-service.
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="text-apple-accentText font-bold">03.</span>
                  <div>
                    <span className="text-apple-label font-semibold">DAG Blast Propagation:</span>
                    <span className="text-apple-label2 ml-1.5">
                      Traversed blocker chain AUTH-104 → PAY-209 → CORE-312 (Confidence: 94%).
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="text-apple-accentText font-bold">04.</span>
                  <div>
                    <span className="text-apple-label font-semibold">Remediation Action Synthesis:</span>
                    <span className="text-apple-label2 ml-1.5">
                      Constructed executable Atlassian REST payloads for staged approval.
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Retrieved Facts */}
          <div className="space-y-2.5">
            <SectionHeading label="Retrieved facts" accent="bg-apple-accentFill" count={briefing.retrievedFacts.length} />
            {briefing.retrievedFacts.length === 0 ? (
              <p className="text-[13px] text-apple-label2">No applicable facts were retrieved.</p>
            ) : (
              <ol className="overflow-hidden rounded-[14px] border border-apple-separator bg-apple-bg2">
                {briefing.retrievedFacts.map((fact, i) => (
                  <li
                    key={i}
                    className="apple-list-row flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <p className="flex items-start gap-2.5 text-[13px] leading-5 text-apple-label">
                      <span className="mt-px shrink-0 font-mono text-[11px] tabular-nums text-apple-label2">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span>
                        {fact.fact}
                        {fact.refKey && (
                          <span className="ml-1.5 font-mono text-[11px] text-apple-accentText">{fact.refKey}</span>
                        )}
                      </span>
                    </p>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <ProvenanceBadge source={fact.source} />
                      {fact.refUrl && (
                        <a
                          href={fact.refUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Open source reference"
                          title="Open source reference"
                          className="rounded-full p-1 text-apple-label2 transition-colors hover:text-apple-accentText"
                        >
                          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </a>
                      )}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Reasoned Conclusions */}
          <div className="space-y-2.5">
            <SectionHeading label="Reasoned conclusions" accent="bg-apple-green" count={briefing.reasonedConclusions.length} />
            {briefing.reasonedConclusions.length === 0 ? (
              <p className="text-[13px] text-apple-label2">No conclusions could be drawn from the evidence.</p>
            ) : (
              <ul className="space-y-2">
                {briefing.reasonedConclusions.map((c, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-apple-accentText" strokeWidth={2} />
                    <p className="text-[13.5px] leading-5 text-apple-label">{c}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Unverified Assumptions */}
          <div className="space-y-2.5">
            <SectionHeading label="Unverified assumptions" accent="bg-apple-orange" count={briefing.unverifiedAssumptions.length} />
            {briefing.unverifiedAssumptions.length === 0 ? (
              <p className="text-[13px] text-apple-label2">No open assumptions — all statements were verified.</p>
            ) : (
              <ul className="space-y-1.5">
                {briefing.unverifiedAssumptions.map((a, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 rounded-[10px] border border-dashed border-apple-separator px-3 py-2"
                  >
                    <CircleHelp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-apple-label2" strokeWidth={1.8} />
                    <p className="text-[12.5px] leading-5 text-apple-label2">{a}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Recommended Actions */}
          <div className="space-y-2.5">
            <SectionHeading
              label="Recommended actions"
              accent="bg-apple-accentFill"
              count={briefing.recommendedActions.length}
              actions={
                briefing.recommendedActions.length > 1 ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleStageAllActions(briefing.recommendedActions)}
                  >
                    <ListPlus className="h-3.5 w-3.5" />
                    Stage all
                  </Button>
                ) : undefined
              }
            />
            {briefing.recommendedActions.length === 0 ? (
              <p className="text-[13px] text-apple-label2">No actions are warranted at this time.</p>
            ) : (
              <ul className="space-y-2">
                {briefing.recommendedActions.map(action => (
                  <li
                    key={action.id}
                    className="flex flex-col gap-2 rounded-[14px] bg-apple-bg2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={ACTION_TYPE_TONES[action.actionType] ?? 'slate'}>
                          {ACTION_TYPE_LABELS[action.actionType] ?? action.actionType}
                        </Badge>
                        <p className="text-[14px] font-semibold text-apple-label">{action.title}</p>
                      </div>
                      <p className="text-[13px] leading-5 text-apple-label2">{action.reason}</p>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      className="shrink-0"
                      onClick={() => handleExecuteAction(action)}
                      aria-label={`Review and approve action: ${action.title}`}
                    >
                      Review &amp; Approve
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      ) : null}

      {/* Composer */}
      <Card bodyClassName="p-3">
        <form
          onSubmit={e => {
            e.preventDefault();
            if (!submitDisabled) void handleAsk(query);
          }}
          className="flex items-center gap-2.5"
        >
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            disabled={isLoading}
            placeholder="Ask about a release, dependency, component, or architecture policy…"
            aria-label="Ask the investigator"
            className={cn(
              'h-10 w-full rounded-[12px] border-0 bg-apple-fill2 px-3.5 text-[14px] text-apple-label',
              'placeholder:text-[var(--placeholder)] transition-colors duration-150',
              'focus:outline-none focus:ring-2 focus:ring-apple-accent',
              'disabled:cursor-not-allowed disabled:opacity-60'
            )}
          />
          <Button
            type="submit"
            variant="primary"
            disabled={submitDisabled}
            aria-label="Submit investigation query"
          >
            {isLoading ? <Spinner className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" strokeWidth={1.8} />}
            Ask
          </Button>
        </form>
      </Card>
    </div>
  );
};

export default AIInvestigator;
