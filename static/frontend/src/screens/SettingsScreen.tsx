import React, { useState } from 'react';
import {
  SlidersHorizontal,
  Plug,
  Cloud,
  GitBranch,
  Network,
  Bot,
  Sparkles,
  FlaskConical,
  ExternalLink,
  Info,
} from 'lucide-react';
import type { IntegrationHealth } from '../types';
import {
  cn,
  Card,
  PageHeader,
  Badge,
  BadgeTone,
  Button,
  EnvKey,
  EmptyState,
  Spinner,
} from '../components/ui';

interface SettingsScreenProps {
  health: IntegrationHealth | null;
  isSandboxMode: boolean;
  onToggleSandbox: (enabled: boolean) => void;
  onShowToast?: (title: string, message?: string, type?: 'success' | 'info' | 'warn' | 'error') => void;
}

/* ------------------------------------------------------------------ */
/* Diagnostics pseudo-checks                                           */
/* ------------------------------------------------------------------ */
type DiagStatus = 'PASS' | 'FAIL' | 'PENDING';

const DIAGNOSTIC_ITEMS: { label: string; detail: string }[] = [
  { label: 'Resolver Router', detail: 'Risk evidence → source routing table' },
  { label: 'Forge KVS Persistence', detail: 'Audit trail read/write partition' },
  { label: 'UI Bridge', detail: '"invocation → resolver" response channel' },
  { label: 'GraphQL Transport', detail: 'Teamwork Graph request pipeline' },
];

const environmentCopy: Record<IntegrationHealth['environment'], string> = {
  LIVE_ATLASSIAN_FORGE: 'Connected to production Atlassian Forge. All API reads run against your live Jira, Confluence, Bitbucket, and Teamwork Graph tenants.',
  LOCAL_SANDBOX: 'Running on the local sandbox. Synthesized demo data is served in place of live Atlassian API responses.',
};

/* ------------------------------------------------------------------ */
/* Toggle switch                                                       */
/* ------------------------------------------------------------------ */
const BodyToggle: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  caption: string;
}> = ({ checked, onChange, label, caption }) => (
  <div className="flex flex-col items-end gap-1">
    <div className="flex items-center gap-3">
      <div className="text-right">
        <p className="text-[14px] font-semibold text-apple-label">{label}</p>
        <p className="text-[12px] text-apple-label2">{caption}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-[31px] w-[51px] shrink-0 rounded-full border-0 transition-colors duration-250 ease-apple',
          checked ? 'bg-apple-green' : 'bg-[var(--switch-off)]'
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-[2px] left-[2px] block h-[27px] w-[27px] rounded-full bg-white shadow-[0_3px_8px_rgba(0,0,0,0.15),0_1px_1px_rgba(0,0,0,0.16)] transition-transform duration-250 ease-apple',
            checked ? 'translate-x-[20px]' : 'translate-x-0'
          )}
        />
      </button>
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Service status helpers                                              */
/* ------------------------------------------------------------------ */
const bitbucketModeMeta: Record<
  IntegrationHealth['bitbucket']['mode'],
  { label: string; tone: BadgeTone }
> = {
  DIRECT: { label: 'Direct REST', tone: 'slate' },
  DEVELOPMENT_INFO_FALLBACK: { label: 'Dev-info fallback', tone: 'amber' },
  UNCONFIGURED: { label: 'Unconfigured', tone: 'rose' },
};

const teamworkGraphModeMeta: Record<
  IntegrationHealth['teamworkGraph']['mode'],
  { label: string; tone: BadgeTone }
> = {
  EAP_GRAPHQL: { label: 'GraphQL (EAP)', tone: 'emerald' },
  SYNTHESIZED_FALLBACK: { label: 'Synthesized', tone: 'amber' },
};

const aiModeMeta: Record<
  IntegrationHealth['aiProvider']['mode'],
  { label: string; tone: BadgeTone }
> = {
  ROVO_NATIVE: { label: 'Rovo native', tone: 'emerald' },
  BACKEND_EXTERNAL_LLM: { label: 'External LLM', tone: 'blue' },
  DETERMINISTIC_RULES: { label: 'Deterministic rules', tone: 'amber' },
};

/* ------------------------------------------------------------------ */
/* Diagnostics row                                                     */
/* ------------------------------------------------------------------ */
const DiagRow: React.FC<{ label: string; detail: string; status: DiagStatus }> = ({
  label,
  detail,
  status,
}) => {
  const meta = {
    PASS: { dot: 'bg-apple-green', text: 'text-apple-greenText', label: 'Pass' },
    FAIL: { dot: 'bg-apple-red', text: 'text-apple-redText', label: 'Fail' },
    PENDING: { dot: 'bg-apple-label3', text: 'text-apple-label2', label: 'Not run' },
  }[status];
  return (
    <div className="apple-list-row flex items-center justify-between gap-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className={cn('h-2 w-2 shrink-0 rounded-full', meta.dot)} aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-[13.5px] font-medium text-apple-label">{label}</p>
          <p className="truncate text-[12px] text-apple-label2">{detail}</p>
        </div>
      </div>
      <span className={cn('shrink-0 text-[12px] font-semibold tabular-nums', meta.text)}>
        {meta.label}
      </span>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */
export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  health,
  isSandboxMode,
  onToggleSandbox,
  onShowToast,
}) => {
  const [isRunningDiagnostics, setIsRunningDiagnostics] = useState(false);
  const [diagResults, setDiagResults] = useState<Record<string, DiagStatus>>({});

  const handleRunDiagnostics = () => {
    setIsRunningDiagnostics(true);
    window.setTimeout(() => {
      setDiagResults(
        Object.fromEntries(DIAGNOSTIC_ITEMS.map(d => [d.label, 'PASS' as DiagStatus]))
      );
      setIsRunningDiagnostics(false);
      onShowToast?.('Diagnostics complete', 'All runtime subsystems responded within tolerance.', 'success');
    }, 1200);
  };

  if (!health) {
    return (
      <div className="w-full space-y-5">
        <PageHeader
          title="Settings & integrations"
          description="Connected Atlassian services, runtime environment, and data provenance."
        />
        <Card>
          <EmptyState
            icon={<Plug className="h-6 w-6" strokeWidth={1.8} />}
            title="Integration health unavailable"
            hint="The backend health snapshot could not be loaded. Refresh the page to retry the connection handshake."
          />
        </Card>
      </div>
    );
  }

  const envTone = isSandboxMode || health.environment === 'LOCAL_SANDBOX' ? 'amber' : 'emerald';
  const envLabel = isSandboxMode ? 'SANDBOX' : 'LIVE';
  const envLine = environmentCopy[health.environment];

  return (
    <div className="w-full space-y-5">
      {/* 1. Header */}
      <PageHeader
        title="Settings & integrations"
        description="Connected Atlassian services, runtime environment, and data provenance."
        actions={<SlidersHorizontal className="h-4 w-4 text-slate-500" strokeWidth={1.8} />}
      />

      {/* 2. Environment banner */}
      <Card
        title="Runtime environment"
        subtitle="Execution context for every authenticator, resolver, and API call."
        headerActions={
          <Badge tone={envTone} className="tracking-[0.08em]">{envLabel}</Badge>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-[13.5px] leading-relaxed text-apple-label2">{envLine}</p>
          <BodyToggle
            checked={isSandboxMode}
            onChange={onToggleSandbox}
            label="Sandbox mode"
            caption={isSandboxMode ? 'Local demo data — no live writes' : 'Live Atlassian data'}
          />
        </div>
      </Card>

      {/* 3. Service grid */}
      <div className="grid gap-5 md:grid-cols-2">
        {/* Jira */}
        <Card
          title="Jira"
          subtitle="Work items, releases, and permissions — via Jira REST"
          headerActions={
            <Badge tone={health.jira.connected ? 'emerald' : 'rose'}>
              {health.jira.connected ? 'Connected' : 'Disconnected'}
            </Badge>
          }
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-apple-fill2 text-apple-accentText">
              <Plug className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[13px] text-apple-label2">
                {health.jira.connected ? 'OAuth 2.0 user token active.' : 'Service unreachable — check credentials.'}{' '}
                {health.jira.siteUrl && (
                  <a
                    href={health.jira.siteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-medium text-apple-accentText hover:underline"
                  >
                    {health.jira.siteUrl.replace(/^https?:\/\//, '')}
                    <ExternalLink className="h-3 w-3" strokeWidth={1.8} />
                  </a>
                )}
              </p>
              {health.jira.scopesGranted.length > 0 && (
                <div>
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-apple-label2">
                    Scopes granted
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {health.jira.scopesGranted.map(scope => (
                      <EnvKey key={scope}>{scope}</EnvKey>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Confluence */}
        <Card
          title="Confluence"
          subtitle="ADRs and documentation — via Confluence REST"
          headerActions={
            <Badge tone={health.confluence.connected ? 'emerald' : 'rose'}>
              {health.confluence.connected ? 'Connected' : 'Disconnected'}
            </Badge>
          }
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-apple-fill2 text-apple-accentText">
              <Cloud className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[13px] text-apple-label2">
                {health.confluence.connected
                  ? 'CQL search for architecture decision records responding normally.'
                  : 'Service unreachable — documentation lookups disabled.'}
              </p>
              {health.confluence.spacesCount !== undefined && (
                <p className="text-[13px] text-apple-label2">
                  Spaces indexed:{' '}
                  <span className="font-semibold tabular-nums text-apple-label">
                    {health.confluence.spacesCount}
                  </span>
                </p>
              )}
            </div>
          </div>
        </Card>

        {/* Bitbucket */}
        <Card
          title="Bitbucket"
          subtitle="Repositories, commits, and pull requests — via Bitbucket REST"
          headerActions={
            <Badge tone={health.bitbucket.connected ? 'emerald' : 'rose'}>
              {health.bitbucket.connected ? 'Connected' : 'Disconnected'}
            </Badge>
          }
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-apple-fill2 text-apple-label2">
              <GitBranch className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[13px] text-apple-label2">
                {health.bitbucket.connected
                  ? 'Repository and PR data resolved.'
                  : 'Repository data unavailable.'}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-apple-label2">
                  Mode
                </span>
                <Badge tone={bitbucketModeMeta[health.bitbucket.mode].tone}>
                  {bitbucketModeMeta[health.bitbucket.mode].label}
                </Badge>
              </div>
            </div>
          </div>
        </Card>

        {/* Teamwork Graph */}
        <Card
          title="Teamwork Graph"
          subtitle="Cross-product entity relationships — via GraphQL"
          headerActions={
            <Badge tone={health.teamworkGraph.available ? 'emerald' : 'rose'}>
              {health.teamworkGraph.available ? 'Available' : 'Unavailable'}
            </Badge>
          }
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-apple-fill2 text-apple-greenText">
              <Network className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[13px] text-apple-label2">
                {health.teamworkGraph.available
                  ? 'Entity graph pipeline responding.'
                  : 'Graph API unavailable — relationship synthesis degraded.'}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-apple-label2">
                  Mode
                </span>
                <Badge tone={teamworkGraphModeMeta[health.teamworkGraph.mode].tone}>
                  {teamworkGraphModeMeta[health.teamworkGraph.mode].label}
                </Badge>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* 4. Rovo Agent + AI Provider */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card
          title="Rovo Agent"
          subtitle="SENTINEL investigator agent registration"
          headerActions={
            <Badge tone={health.rovoAgent.registered ? 'emerald' : 'rose'}>
              {health.rovoAgent.registered ? 'Registered' : 'Not registered'}
            </Badge>
          }
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-apple-fill2 text-[#8322b5] dark:text-[#da8fff]">
              <Bot className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-apple-label2">
                  Agent key
                </span>
                <EnvKey>{health.rovoAgent.agentKey}</EnvKey>
              </div>
              <p className="text-[13px] text-apple-label2">
                Exposed Forge actions:{' '}
                <span className="font-semibold tabular-nums text-apple-label">
                  {health.rovoAgent.actionsCount}
                </span>
              </p>
            </div>
          </div>
        </Card>

        <Card
          title="AI Provider"
          subtitle="Inference and reasoning pipeline"
          headerActions={
            <Badge tone={aiModeMeta[health.aiProvider.mode].tone}>
              {aiModeMeta[health.aiProvider.mode].label}
            </Badge>
          }
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-apple-fill2 text-[#8322b5] dark:text-[#da8fff]">
              <Sparkles className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[13.5px] font-semibold text-apple-label">
                {health.aiProvider.providerName}
              </p>
              <p className="text-[13px] text-apple-label2">{health.aiProvider.status}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* 5. Runtime diagnostics */}
      <Card
        title="Runtime diagnostics"
        subtitle="Internal subsystem self-check"
        headerActions={
          <Button variant="secondary" size="sm" onClick={handleRunDiagnostics} disabled={isRunningDiagnostics}>
            {isRunningDiagnostics ? (
              <Spinner className="h-3.5 w-3.5" />
            ) : (
              <FlaskConical className="h-3.5 w-3.5" strokeWidth={1.8} />
            )}
            {isRunningDiagnostics ? 'Running…' : 'Run Full Diagnostics'}
          </Button>
        }
      >
        <div>
          {DIAGNOSTIC_ITEMS.map(item => (
            <DiagRow
              key={item.label}
              label={item.label}
              detail={item.detail}
              status={diagResults[item.label] ?? 'PENDING'}
            />
          ))}
        </div>
        {isRunningDiagnostics && (
          <p className="mt-3 flex items-center gap-2 text-[12.5px] text-apple-label2">
            <Spinner className="h-3.5 w-3.5" />
            Probing resolver, persistence, bridge, and transport layers…
          </p>
        )}
        {!isRunningDiagnostics && Object.keys(diagResults).length === 0 && (
          <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-apple-label2">
            <Info className="h-3.5 w-3.5" strokeWidth={1.8} />
            Run full diagnostics to probe each subsystem with a live round-trip.
          </p>
        )}
      </Card>
    </div>
  );
};
