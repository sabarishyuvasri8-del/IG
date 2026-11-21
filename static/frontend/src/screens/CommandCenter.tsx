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
    { label: 'Nodes mapped', value: graph.totalNodes, tone: 'text-slate-200' },
    { label: 'Relationships traced', value: graph.totalEdges, tone: 'text-slate-200' },
    { label: 'Blocker edges', value: graph.blockersCount, tone: 'text-rose-300' },
    { label: 'Cross-project links', value: graph.crossProjectCount, tone: 'text-slate-200' },
    {
      label: 'Unowned components',
      value: graph.unownedComponentsCount,
      tone: graph.unownedComponentsCount > 0 ? 'text-amber-300' : 'text-emerald-300',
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div
          onClick={() => {
            sound.play('click');
            if (topRisks[0]) onSelectRisk(topRisks[0]);
            onNavigate('risk-explorer' as ScreenId);
          }}
          className="group flex flex-col justify-between p-3.5 rounded-xl border border-rose-500/30 bg-rose-950/20 hover:border-rose-500/50 hover:bg-rose-950/30 transition-all cursor-pointer shadow-panel"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-rose-300 uppercase tracking-wider">
              <OctagonAlert size={13} /> Top Blocker
            </span>
            <span className="font-mono text-[10px] text-rose-400">AUTH-104</span>
          </div>
          <p className="mt-2 text-xs font-medium text-slate-200 line-clamp-1">
            Session Fixation in OAuth Token Handler
          </p>
          <span className="mt-2 flex items-center gap-1 text-[11px] text-rose-400 group-hover:text-rose-300">
            Stage mitigation <ArrowRight size={11} />
          </span>
        </div>

        <div
          onClick={() => {
            sound.play('click');
            onNavigate('decision-intel' as ScreenId);
          }}
          className="group flex flex-col justify-between p-3.5 rounded-xl border border-violet-500/30 bg-violet-950/20 hover:border-violet-500/50 hover:bg-violet-950/30 transition-all cursor-pointer shadow-panel"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-violet-300 uppercase tracking-wider">
              <Zap size={13} /> Architecture Drift
            </span>
            <span className="font-mono text-[10px] text-violet-400">ADR-014</span>
          </div>
          <p className="mt-2 text-xs font-medium text-slate-200 line-clamp-1">
            Synchronous Payment Webhook Violation
          </p>
          <span className="mt-2 flex items-center gap-1 text-[11px] text-violet-400 group-hover:text-violet-300">
            View governance conflict <ArrowRight size={11} />
          </span>
        </div>

        <div
          onClick={() => {
            sound.play('click');
            onNavigate('release-guardian' as ScreenId);
          }}
          className="group flex flex-col justify-between p-3.5 rounded-xl border border-cyan-500/30 bg-cyan-950/20 hover:border-cyan-500/50 hover:bg-cyan-950/30 transition-all cursor-pointer shadow-panel"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-300 uppercase tracking-wider">
              <Calendar size={13} /> Deployment SLA
            </span>
            <span className="font-mono text-[10px] text-cyan-400">Nov 22, 2026</span>
          </div>
          <p className="mt-2 text-xs font-medium text-slate-200 line-clamp-1">
            3 days remaining until code freeze
          </p>
          <span className="mt-2 flex items-center gap-1 text-[11px] text-cyan-400 group-hover:text-cyan-300">
            Simulate release gate <ArrowRight size={11} />
          </span>
        </div>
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
              <ChevronRight className="h-3.5 w-3.5 ml-1" strokeWidth={1.8} />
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
            <ul className="divide-y divide-white/[0.05]">
              {topRisks.map(risk => (
                <li key={risk.id}>
                  <button
                    onClick={() => {
                      sound.play('click');
                      onSelectRisk(risk);
                      onNavigate('risk-explorer' as ScreenId);
                    }}
                    className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-white/[0.025] focus:outline-none focus-visible:bg-white/[0.03]"
                  >
                    <SeverityBadge severity={risk.severity} className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium text-slate-200">{risk.title}</p>
                      <div className="mt-1 flex min-w-0 items-center gap-2">
                        <span className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
                          {titleCase(risk.category)}
                        </span>
                        <span className="text-slate-700">·</span>
                        <span className="truncate font-mono text-[10.5px] text-slate-500">
                          {risk.relatedIssueKeys.join(' · ') || 'No linked issues'}
                        </span>
                      </div>
                    </div>
                    <ConfidenceMeter value={risk.confidence} className="hidden shrink-0 sm:flex" />
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-600 transition-colors duration-150 group-hover:text-slate-400"
                      strokeWidth={1.8}
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Right column */}
        <div className="space-y-5">
          {/* Release Activity with Filter */}
          <Card
            title="Release activity"
            subtitle="Real-time workspace signals"
            bodyClassName="p-0"
            headerActions={
              <div className="flex items-center gap-1">
                {(['ALL', 'RISK_DETECTED', 'POLICY_VIOLATION'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => {
                      sound.play('tab');
                      setActivityFilter(f);
                    }}
                    className={cn(
                      'px-2 py-0.5 rounded text-[10px] font-medium transition-colors',
                      activityFilter === f
                        ? 'bg-white/[0.08] text-slate-200'
                        : 'text-slate-500 hover:text-slate-300'
                    )}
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
              <ol className="px-4 py-4 max-h-64 overflow-y-auto">
                {filteredActivity.map((act, i) => (
                  <li key={i} className="relative flex gap-2.5 pb-4 last:pb-0">
                    {i < filteredActivity.length - 1 && (
                      <span className="absolute left-[3px] top-3 h-full w-px bg-white/[0.06]" aria-hidden />
                    )}
                    <span
                      className={cn(
                        'relative mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ring-2 ring-sentinel-850',
                        act.type === 'RISK_DETECTED'
                          ? 'bg-rose-400'
                          : act.type === 'POLICY_VIOLATION'
                            ? 'bg-amber-400'
                            : 'bg-cyan-400'
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-[12px] leading-5 text-slate-300">{act.text}</p>
                      <span className="mt-0.5 flex items-center gap-1 text-[10.5px] text-slate-500">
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
                  <div className="flex items-center justify-between gap-3 text-[11.5px]">
                    <span className="text-slate-500">{row.label}</span>
                    <span className={cn('font-medium tabular-nums', row.tone)}>{row.value}</span>
                  </div>
                  {row.bar !== undefined && (
                    <ProgressBar
                      value={row.bar}
                      tone={row.bar > 0 ? 'warning' : 'success'}
                      className="h-0.5"
                    />
                  )}
                </div>
              ))}

              {/* 7-Day Velocity Mini Sparkline */}
              <div className="pt-2 border-t border-slate-700/30">
                <div className="flex items-center justify-between text-[11px] mb-2 text-slate-400">
                  <span>7-Day Blocker Inflow</span>
                  <span className="font-mono text-rose-400 font-semibold">+4 net</span>
                </div>
                <div className="flex items-end justify-between gap-1 h-10 px-1">
                  {VELOCITY_HISTORY.map((vh, idx) => (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className="w-full rounded-sm bg-rose-500/30 hover:bg-rose-500/50 transition-colors"
                        style={{ height: `${(vh.blockers / 4) * 28 + 4}px` }}
                        title={`${vh.day}: ${vh.blockers} blockers`}
                      />
                      <span className="text-[9px] font-mono text-slate-500">{vh.day}</span>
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
        onClick={() => {
          sound.play('click');
          onNavigate('release-guardian' as ScreenId);
        }}
        className="group flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-sentinel-850 px-4 py-3 text-left shadow-panel transition-colors duration-150 hover:border-white/[0.12] hover:bg-sentinel-800/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/[0.06] bg-white/[0.03] text-cyan-400">
            <Gauge className="h-3.5 w-3.5" strokeWidth={1.8} />
          </span>
          <p className="text-[12px] text-slate-400">
            <span className="font-medium text-slate-200">What happens if we deploy now?</span>{' '}
            Score current code state against release gates with deductive point breakdown.
          </p>
        </div>
        <span className="flex items-center gap-1 text-[11.5px] font-medium text-slate-400 transition-colors group-hover:text-slate-200">
          Open Release Guardian
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.8} />
        </span>
      </button>
    </div>
  );
};

export default CommandCenter;
