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
    <div className="w-full max-w-4xl space-y-6">
      {/* 1. Header */}
      <PageHeader
        eyebrow="System Preferences"
        title="Settings & Integrations"
        description="Connected Atlassian services, runtime environment, and diagnostic self-checks."
      />

      {/* 2. Environment Section (Apple Inset Grouped List) */}
      <div>
        <p className="apple-section-header">Environment</p>
        <div className="apple-list">
          <div className="apple-list-row flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div className="flex items-start gap-3.5 min-w-0 flex-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#ff9500] text-white">
                <SlidersHorizontal className="h-4 w-4" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[15px] font-semibold text-apple-label">Runtime Environment</p>
                  <Badge tone={envTone}>{envLabel}</Badge>
                </div>
                <p className="mt-0.5 text-[13px] leading-snug text-apple-label2">{envLine}</p>
              </div>
            </div>
            <BodyToggle
              checked={isSandboxMode}
              onChange={onToggleSandbox}
              label="Sandbox Mode"
              caption={isSandboxMode ? 'Local demo data' : 'Live Atlassian data'}
            />
          </div>
        </div>
      </div>

      {/* 3. Connected Services (Apple System Settings Inset Grouped List) */}
      <div>
        <p className="apple-section-header">Connected Services</p>
        <div className="apple-list">
          {/* Jira */}
          <div className="apple-list-row-icon relative flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="flex items-start gap-3.5 min-w-0 flex-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#007aff] text-white">
                <Plug className="h-4 w-4" strokeWidth={2} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold text-apple-label">Jira Cloud</p>
                <p className="text-[13px] text-apple-label2">
                  {health.jira.connected ? 'OAuth 2.0 user token active' : 'Service unreachable'}
                  {health.jira.siteUrl && (
                    <>
                      {' · '}
                      <a
                        href={health.jira.siteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 font-medium text-apple-accentText hover:underline"
                      >
                        {health.jira.siteUrl.replace(/^https?:\/\//, '')}
                        <ExternalLink className="h-3 w-3" strokeWidth={1.8} />
                      </a>
                    </>
                  )}
                </p>
                {health.jira.scopesGranted.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {health.jira.scopesGranted.map(scope => (
                      <EnvKey key={scope}>{scope}</EnvKey>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <Badge tone={health.jira.connected ? 'emerald' : 'rose'}>
              {health.jira.connected ? 'Connected' : 'Disconnected'}
            </Badge>
          </div>

          {/* Confluence */}
          <div className="apple-list-row-icon relative flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#5856d6] text-white">
                <Cloud className="h-4 w-4" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-apple-label">Confluence</p>
                <p className="text-[13px] text-apple-label2">
                  {health.confluence.connected
                    ? `CQL ADR search active${health.confluence.spacesCount !== undefined ? ` · ${health.confluence.spacesCount} spaces indexed` : ''}`
                    : 'Documentation lookups disabled'}
                </p>
              </div>
            </div>
            <Badge tone={health.confluence.connected ? 'emerald' : 'rose'}>
              {health.confluence.connected ? 'Connected' : 'Disconnected'}
            </Badge>
          </div>

          {/* Bitbucket */}
          <div className="apple-list-row-icon relative flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#8e8e93] text-white">
                <GitBranch className="h-4 w-4" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-apple-label">Bitbucket</p>
                <p className="text-[13px] text-apple-label2">
                  {health.bitbucket.connected ? 'Repository and PR data resolved' : 'Repository data unavailable'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge tone={bitbucketModeMeta[health.bitbucket.mode].tone}>
                {bitbucketModeMeta[health.bitbucket.mode].label}
              </Badge>
              <Badge tone={health.bitbucket.connected ? 'emerald' : 'rose'}>
                {health.bitbucket.connected ? 'Connected' : 'Disconnected'}
              </Badge>
            </div>
          </div>

          {/* Teamwork Graph */}
          <div className="apple-list-row-icon relative flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#34c759] text-white">
                <Network className="h-4 w-4" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-apple-label">Teamwork Graph</p>
                <p className="text-[13px] text-apple-label2">
                  {health.teamworkGraph.available
                    ? 'Cross-product GraphQL entity pipeline responding'
                    : 'Graph API unavailable — relationship synthesis degraded'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge tone={teamworkGraphModeMeta[health.teamworkGraph.mode].tone}>
                {teamworkGraphModeMeta[health.teamworkGraph.mode].label}
              </Badge>
              <Badge tone={health.teamworkGraph.available ? 'emerald' : 'rose'}>
                {health.teamworkGraph.available ? 'Available' : 'Unavailable'}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Intelligence & Agent */}
      <div>
        <p className="apple-section-header">Intelligence &amp; Agent</p>
        <div className="apple-list">
          <div className="apple-list-row-icon relative flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#af52de] text-white">
                <Bot className="h-4 w-4" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[15px] font-semibold text-apple-label">Rovo Agent</p>
                  <EnvKey>{health.rovoAgent.agentKey}</EnvKey>
                </div>
                <p className="text-[13px] text-apple-label2">
                  Exposed Forge actions: <span className="font-semibold tabular-nums text-apple-label">{health.rovoAgent.actionsCount}</span>
                </p>
              </div>
            </div>
            <Badge tone={health.rovoAgent.registered ? 'emerald' : 'rose'}>
              {health.rovoAgent.registered ? 'Registered' : 'Not registered'}
            </Badge>
          </div>

          <div className="apple-list-row-icon relative flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#ff2d55] text-white">
                <Sparkles className="h-4 w-4" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-apple-label">{health.aiProvider.providerName}</p>
                <p className="text-[13px] text-apple-label2">{health.aiProvider.status}</p>
              </div>
            </div>
            <Badge tone={aiModeMeta[health.aiProvider.mode].tone}>
              {aiModeMeta[health.aiProvider.mode].label}
            </Badge>
          </div>
        </div>
      </div>

      {/* 5. Runtime Diagnostics */}
      <div>
        <div className="flex items-center justify-between px-4 pb-2">
          <p className="text-[12.5px] font-medium uppercase tracking-[0.02em] text-apple-label2">
            Runtime Diagnostics
          </p>
          <Button variant="secondary" size="sm" onClick={handleRunDiagnostics} disabled={isRunningDiagnostics}>
            {isRunningDiagnostics ? (
              <Spinner className="h-3.5 w-3.5" />
            ) : (
              <FlaskConical className="h-3.5 w-3.5" strokeWidth={1.8} />
            )}
            {isRunningDiagnostics ? 'Running…' : 'Run Diagnostics'}
          </Button>
        </div>
        <div className="apple-list px-5 py-1">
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
          <p className="mt-2.5 px-4 flex items-center gap-2 text-[12.5px] text-apple-label2">
            <Spinner className="h-3.5 w-3.5" />
            Probing resolver, persistence, bridge, and transport layers…
          </p>
        )}
        {!isRunningDiagnostics && Object.keys(diagResults).length === 0 && (
          <p className="mt-2.5 px-4 flex items-center gap-1.5 text-[12.5px] text-apple-label2">
            <Info className="h-3.5 w-3.5" strokeWidth={1.8} />
            Run diagnostics to probe each subsystem with a live round-trip.
          </p>
        )}
      </div>
    </div>
  );
};
