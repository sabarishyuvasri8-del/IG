import React, { useState, useMemo } from 'react';
import {
  ShieldAlert,
  OctagonAlert,
  Gauge,
  Network,
  ChevronRight,
  Clock,
  Radar,
  Activity,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  Zap,
  ArrowRight,
  Sparkles,
  Calendar,
} from 'lucide-react';
import {
  Card,
  PageHeader,
  StatTile,
  Badge,
  Button,
  EmptyState,
  ConfidenceMeter,
  ProgressBar,
  Chip,
} from '../components/ui';
import { SeverityBadge } from '../components/SeverityBadge';
import { RiskItem } from '../types';
import type { ScreenId } from '../components/Sidebar';
import { sound } from '../utils/sound';
import { cn } from '../utils/cn';

export interface CommandCenterProps {
  data: any;
  onNavigate: (screen: ScreenId) => void;
  onSelectRisk: (risk: RiskItem) => void;
  onShowToast?: (title: string, message?: string, type?: 'success' | 'info' | 'warn' | 'error') => void;
}

const humanizeVerdict = (verdict: string): string =>
  (verdict ?? '')
    .toLowerCase()
    .split('_')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

const titleCase = (value: string) =>
  value
    .toLowerCase()
    .split('_')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

// 7-day velocity mock trend data
const VELOCITY_HISTORY = [
  { day: 'Mon', blockers: 2, resolved: 1 },
  { day: 'Tue', blockers: 3, resolved: 2 },
  { day: 'Wed', blockers: 3, resolved: 4 },
  { day: 'Thu', blockers: 4, resolved: 2 },
  { day: 'Fri', blockers: 4, resolved: 3 },
  { day: 'Sat', blockers: 4, resolved: 1 },
  { day: 'Today', blockers: 4, resolved: 0 },
];

export const CommandCenter: React.FC<CommandCenterProps> = ({
  data,
  onNavigate,
  onSelectRisk,
}) => {
  const [activityFilter, setActivityFilter] = useState<'ALL' | 'RISK_DETECTED' | 'POLICY_VIOLATION' | 'SIMULATION'>('ALL');

  const activity: { type: string; text: string; time: string }[] = data?.recentActivity ?? [];
  const topRisks: RiskItem[] = data?.topRisks ?? [];

  const filteredActivity = useMemo(() => {
    if (activityFilter === 'ALL') return activity;
    return activity.filter(a => a.type === activityFilter);
  }, [activity, activityFilter]);

  if (!data) {
    return (
      <EmptyState
        title="Loading command center"
        hint="Fetching release posture and risk intelligence from the connected Atlassian workspace."
      />
    );
  }

  const scoreTone =
    data.readinessScore >= 85 ? 'success' : data.readinessScore >= 65 ? 'warning' : 'critical';
  const riskTone = data.activeRisksCount > 5 ? 'critical' : data.activeRisksCount > 0 ? 'warning' : 'success';
  const blockerTone = data.criticalBlockersCount > 0 ? 'critical' : 'success';

  const graph = data.graphSummary ?? {
    totalNodes: 0,
    totalEdges: 0,
    blockersCount: 0,
    crossProjectCount: 0,
    unownedComponentsCount: 0,
  };

  const graphRows: { label: string; value: string | number; tone: string; bar?: number }[] = [
    { label: 'Nodes mapped', value: graph.totalNodes, tone: 'text-apple-label' },
    { label: 'Relationships traced', value: graph.totalEdges, tone: 'text-apple-label' },
    { label: 'Blocker edges', value: graph.blockersCount, tone: 'text-apple-redText' },
    { label: 'Cross-project links', value: graph.crossProjectCount, tone: 'text-apple-label' },
    {
      label: 'Unowned components',
      value: graph.unownedComponentsCount,
      tone: graph.unownedComponentsCount > 0 ? 'text-apple-orangeText' : 'text-apple-greenText',
      bar: graph.totalNodes > 0 ? graph.unownedComponentsCount / graph.totalNodes : 0,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <PageHeader
        eyebrow="Sprint 44 · Release 2.8.0"
        title={data.projectName || 'Atlas Platform Core'}
        description="Engineering risk telemetry and deployment gate intelligence across Jira, Confluence, Bitbucket, and the Teamwork Graph."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                sound.play('click');
                onNavigate('risk-explorer' as ScreenId);
              }}
            >
              View risk register
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                sound.play('click');
                onNavigate('release-guardian' as ScreenId);
              }}
            >
              <Gauge aria-hidden className="h-3.5 w-3.5 mr-1" strokeWidth={1.8} />
              Run deploy check
            </Button>
          </div>
        }
      />

      {/* Hero metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Active Risks"
          value={data.activeRisksCount}
          sub={data.activeRisksCount > 0 ? 'Open items under review' : 'No open risks'}
          tone={riskTone as any}
          icon={<ShieldAlert className="h-4 w-4" strokeWidth={1.8} />}
        />
        <StatTile
          label="Confirmed Blockers"
          value={data.criticalBlockersCount}
          sub={data.criticalBlockersCount > 0 ? 'Release-gating issues' : 'None blocking release'}
          tone={blockerTone as any}
          icon={<OctagonAlert className="h-4 w-4" strokeWidth={1.8} />}
        />
        <StatTile
          label="Readiness Score"
          value={`${data.readinessScore}/100`}
          sub={humanizeVerdict(data.verdict)}
          tone={scoreTone as any}
          icon={<Radar className="h-4 w-4" strokeWidth={1.8} />}
          footer={
            <ProgressBar
              value={data.readinessScore}
              tone={scoreTone as any}
              className="h-1"
            />
          }
        />
        <StatTile
          label="Open Dependencies"
          value={data.unresolvedDependenciesCount}
          sub="Unresolved blocking edges"
          icon={<Network className="h-4 w-4" strokeWidth={1.8} />}
        />
      </div>

      {/* Quick Command Deck: High-Priority Release Vectors */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => {
            sound.play('click');
            if (topRisks[0]) onSelectRisk(topRisks[0]);
            onNavigate('risk-explorer' as ScreenId);
          }}
          className="group flex flex-col justify-between rounded-[20px] border border-apple-separator bg-apple-cell p-4 text-left shadow-apple-card transition-all duration-150 ease-apple hover:bg-apple-fill2/50 active:scale-[0.99]"
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-apple-redText">
              <OctagonAlert size={14} /> Top Blocker
            </span>
            <span className="font-mono text-[11px] font-semibold text-apple-redText">AUTH-104</span>
          </div>
          <p className="mt-2 text-[14px] font-semibold text-apple-label line-clamp-1">
            Session Fixation in OAuth Token Handler
          </p>
          <span className="mt-2 flex items-center gap-1 text-[12.5px] font-medium text-apple-accentText">
            Stage mitigation <ArrowRight size={12} />
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.play('click');
            onNavigate('decision-intel' as ScreenId);
          }}
          className="group flex flex-col justify-between rounded-[20px] border border-apple-separator bg-apple-cell p-4 text-left shadow-apple-card transition-all duration-150 ease-apple hover:bg-apple-fill2/50 active:scale-[0.99]"
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-apple-orangeText">
              <Zap size={14} /> Architecture Drift
            </span>
            <span className="font-mono text-[11px] font-semibold text-apple-orangeText">ADR-014</span>
          </div>
          <p className="mt-2 text-[14px] font-semibold text-apple-label line-clamp-1">
            Synchronous Payment Webhook Violation
          </p>
          <span className="mt-2 flex items-center gap-1 text-[12.5px] font-medium text-apple-accentText">
            View governance conflict <ArrowRight size={12} />
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.play('click');
            onNavigate('release-guardian' as ScreenId);
          }}
          className="group flex flex-col justify-between rounded-[20px] border border-apple-separator bg-apple-cell p-4 text-left shadow-apple-card transition-all duration-150 ease-apple hover:bg-apple-fill2/50 active:scale-[0.99]"
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-apple-accentText">
              <Calendar size={14} /> Deployment SLA
            </span>
            <span className="font-mono text-[11px] font-semibold text-apple-label2">Nov 22, 2026</span>
          </div>
          <p className="mt-2 text-[14px] font-semibold text-apple-label line-clamp-1">
            3 days remaining until code freeze
          </p>
          <span className="mt-2 flex items-center gap-1 text-[12.5px] font-medium text-apple-accentText">
            Simulate release gate <ArrowRight size={12} />
          </span>
        </button>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Top Risk Vectors */}
        <Card
          title="Top risk vectors"
          subtitle="Highest-signal items threatening this release"
          className="lg:col-span-2"
          headerActions={
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                sound.play('click');
                onNavigate('risk-explorer' as ScreenId);
              }}
            >
              View register
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.8} />
            </Button>
          }
          bodyClassName="p-0"
        >
          {topRisks.length === 0 ? (
            <EmptyState
              icon={<ShieldAlert className="h-5 w-5" strokeWidth={1.8} />}
              title="No active risks detected"
              hint="The release looks healthy."
              className="py-10"
            />
          ) : (
            <ul>
              {topRisks.map(risk => {
                const iconTile =
                  risk.severity === 'CRITICAL'
                    ? 'bg-[#ff3b30] text-white'
                    : risk.severity === 'HIGH'
                      ? 'bg-[#ff9500] text-white'
                      : 'bg-[#007aff] text-white';
                return (
                  <li key={risk.id} className="apple-list-row-icon relative">
                    <button
                      type="button"
                      onClick={() => {
                        sound.play('click');
                        onSelectRisk(risk);
                        onNavigate('risk-explorer' as ScreenId);
                      }}
                      className="group flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors duration-150 hover:bg-apple-fill2/50"
                    >
                      <span
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] shadow-sm',
                          iconTile
                        )}
                        aria-hidden="true"
                      >
                        <ShieldAlert className="h-4 w-4" strokeWidth={2} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-semibold text-apple-label">{risk.title}</p>
                        <div className="mt-0.5 flex min-w-0 items-center gap-2">
                          <span className="text-[12px] font-medium text-apple-label2">
                            {titleCase(risk.category)}
                          </span>
                          <span className="text-apple-label3">·</span>
                          <span className="truncate font-mono text-[11.5px] text-apple-label2">
                            {risk.relatedIssueKeys.join(' · ') || 'No linked issues'}
                          </span>
                        </div>
                      </div>
                      <SeverityBadge severity={risk.severity} className="hidden sm:inline-flex shrink-0" />
                      <ConfidenceMeter value={risk.confidence} className="hidden md:flex shrink-0" />
                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-apple-label3 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-apple-label2"
                        strokeWidth={2.2}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Right column */}
        <div className="space-y-5">
          {/* Release Activity with Segmented Filter */}
          <Card
            title="Release activity"
            subtitle="Real-time workspace signals"
            bodyClassName="p-0"
            headerActions={
              <div className="apple-segmented" role="group" aria-label="Filter activity">
                {(['ALL', 'RISK_DETECTED', 'POLICY_VIOLATION'] as const).map(f => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={activityFilter === f}
                    onClick={() => {
                      sound.play('tab');
                      setActivityFilter(f);
                    }}
                    className="apple-segmented-btn !min-h-[26px] !px-2.5 !text-[11.5px]"
                  >
                    {f === 'ALL' ? 'All' : f === 'RISK_DETECTED' ? 'Risks' : 'Policies'}
                  </button>
                ))}
              </div>
            }
          >
            {filteredActivity.length === 0 ? (
              <EmptyState
                icon={<Activity className="h-5 w-5" strokeWidth={1.8} />}
                title="No recent activity"
                className="py-8"
              />
            ) : (
              <ol className="px-5 py-4 max-h-64 overflow-y-auto">
                {filteredActivity.map((act, i) => (
                  <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
                    {i < filteredActivity.length - 1 && (
                      <span className="absolute left-[4px] top-3 h-full w-[1px] bg-apple-separator" aria-hidden="true" />
                    )}
                    <span
                      className={cn(
                        'relative mt-1.5 h-2 w-2 shrink-0 rounded-full',
                        act.type === 'RISK_DETECTED'
                          ? 'bg-apple-red'
                          : act.type === 'POLICY_VIOLATION'
                            ? 'bg-apple-orange'
                            : 'bg-apple-accent'
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] leading-5 text-apple-label">{act.text}</p>
                      <span className="mt-0.5 flex items-center gap-1 text-[11.5px] text-apple-label2">
                        <Clock className="h-3 w-3" strokeWidth={1.8} />
                        {act.time}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          {/* Graph survey & 7-Day Velocity */}
          <Card title="Graph survey" subtitle="Teamwork Graph telemetry">
            <div className="space-y-3">
              {graphRows.map(row => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-3 text-[13px]">
                    <span className="text-apple-label2">{row.label}</span>
                    <span className={cn('font-semibold tabular-nums', row.tone)}>{row.value}</span>
                  </div>
                  {row.bar !== undefined && (
                    <ProgressBar
                      value={row.bar}
                      tone={row.bar > 0 ? 'warning' : 'success'}
                      className="h-1"
                    />
                  )}
                </div>
              ))}

              {/* 7-Day Velocity Mini Sparkline */}
              <div className="pt-3 border-t border-apple-separator">
                <div className="flex items-center justify-between text-[12px] mb-2 text-apple-label2">
                  <span>7-Day Blocker Inflow</span>
                  <span className="font-mono text-apple-redText font-semibold">+4 net</span>
                </div>
                <div className="flex items-end justify-between gap-1.5 h-10 px-1">
                  {VELOCITY_HISTORY.map((vh, idx) => (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className="w-full rounded-sm bg-[#ff3b30]/25 hover:bg-[#ff3b30]/45 transition-colors"
                        style={{ height: `${(vh.blockers / 4) * 28 + 4}px` }}
                        title={`${vh.day}: ${vh.blockers} blockers`}
                      />
                      <span className="text-[10px] font-mono text-apple-label2">{vh.day}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Context Callout */}
      <button
        type="button"
        onClick={() => {
          sound.play('click');
          onNavigate('release-guardian' as ScreenId);
        }}
        className="group flex w-full flex-wrap items-center justify-between gap-3 rounded-[20px] border border-apple-separator bg-apple-cell px-5 py-3.5 text-left shadow-apple-card transition-colors duration-150 hover:bg-apple-fill2/50"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#007aff]/12 text-apple-accentText">
            <Gauge className="h-4 w-4" strokeWidth={1.8} />
          </span>
          <p className="text-[13px] text-apple-label2">
            <span className="font-semibold text-apple-label">What happens if we deploy now?</span>{' '}
            Score current code state against release gates with deductive point breakdown.
          </p>
        </div>
        <span className="flex items-center gap-1 text-[13px] font-semibold text-apple-accentText">
          Open Release Guardian
          <ChevronRight className="h-4 w-4" strokeWidth={2} />
        </span>
      </button>
    </div>
  );
};

export default CommandCenter;
