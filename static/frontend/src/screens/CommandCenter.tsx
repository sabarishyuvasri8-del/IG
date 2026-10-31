import React, { useState } from 'react';
import {
  AlertOctagon,
  ShieldCheck,
  Network,
  Users,
  ArrowUpRight,
  Sparkles,
  Clock,
  ExternalLink,
  RefreshCw,
  Sliders,
  CheckCircle2,
  TrendingDown,
  Layers,
  Flame,
  Filter
} from 'lucide-react';
import { ReadinessGauge } from '../components/ReadinessGauge';
import { SeverityBadge } from '../components/SeverityBadge';
import { ProvenanceBadge } from '../components/ProvenanceBadge';
import { RiskItem, ReleaseVerdict } from '../types';

interface CommandCenterProps {
  data: {
    projectName: string;
    activeRisksCount: number;
    criticalBlockersCount: number;
    readinessScore: number;
    verdict: ReleaseVerdict;
    unresolvedDependenciesCount: number;
    topRisks: RiskItem[];
    graphSummary: {
      totalNodes: number;
      totalEdges: number;
      blockersCount: number;
      crossProjectCount: number;
      unownedComponentsCount: number;
    };
    recentActivity: { type: string; text: string; time: string }[];
  } | null;
  onNavigate: (screenId: any) => void;
  onSelectRisk: (risk: RiskItem) => void;
  onShowToast?: (title: string, message?: string, type?: 'success' | 'info' | 'warn' | 'error') => void;
}

export const CommandCenter: React.FC<CommandCenterProps> = ({
  data,
  onNavigate,
  onSelectRisk,
  onShowToast
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [activityFilter, setActivityFilter] = useState<string>('ALL');

  if (!data) return <div className="p-8 text-center text-slate-400">Loading Sentinel Command Center...</div>;

  const handleRunScan = () => {
    setIsScanning(true);
    setScanProgress(15);
    const int1 = setTimeout(() => setScanProgress(45), 300);
    const int2 = setTimeout(() => setScanProgress(80), 700);
    const int3 = setTimeout(() => {
      setScanProgress(100);
      setIsScanning(false);
      if (onShowToast) {
        onShowToast('Scan Complete', 'Audited 11 Jira issues, 3 Confluence ADRs, and Teamwork Graph', 'success');
      }
    }, 1100);
  };

  const filteredActivity = data.recentActivity.filter(act => {
    if (activityFilter === 'ALL') return true;
    return act.type === activityFilter;
  });

  const componentsHealth = [
    { name: 'auth-service', lead: 'Elena Rostova', status: 'CRITICAL', blockers: 1, color: 'text-rose-400 bg-rose-500/10 border-rose-500/30' },
    { name: 'payment-gateway', lead: 'Unassigned (None)', status: 'HIGH_RISK', blockers: 1, color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
    { name: 'billing-core', lead: 'Marcus Chen', status: 'MEDIUM', blockers: 1, color: 'text-blue-400 bg-blue-500/10 border-blue-500/30' },
    { name: 'reporting-service', lead: 'Priya Sharma', status: 'HEALTHY', blockers: 0, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' }
  ];

  return (
    <div className="w-full space-y-6">
      {/* Top Banner Alert if elevated risk */}
      {data.readinessScore < 65 && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400 shrink-0">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-rose-200 truncate">
                Release 2.8.0 Deployment Gate: ELEVATED RISK ({data.readinessScore}/100)
              </div>
              <div className="text-xs text-rose-300/80 mt-0.5">
                {data.criticalBlockersCount} confirmed blockers and {data.graphSummary.unownedComponentsCount} unowned components detected. Do not deploy without review.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={handleRunScan}
              disabled={isScanning}
              className="h-9 flex items-center gap-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-slate-200 rounded-lg text-xs font-semibold border border-slate-700 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin text-cyan-400' : ''}`} />
              {isScanning ? `Auditing (${scanProgress}%)` : 'Run Scan'}
            </button>
            <button
              onClick={() => onNavigate('release-guardian')}
              className="h-9 flex items-center gap-1.5 px-3.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold shadow-md shadow-rose-950 transition-colors"
            >
              Investigate Gate
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Readiness Score */}
        <div
          onClick={() => onNavigate('release-guardian')}
          className="p-5 bg-sentinel-900 border border-slate-800 hover:border-cyan-500/40 rounded-xl flex items-center justify-between min-h-[140px] cursor-pointer transition-all group shadow-sm"
        >
          <div className="flex flex-col justify-between h-full">
            <div className="text-xs font-mono uppercase text-slate-400">Release Readiness</div>
            <div className="my-1 text-3xl font-extrabold font-mono text-slate-100 group-hover:text-cyan-300 transition-colors">
              {data.readinessScore}<span className="text-sm text-slate-500">/100</span>
            </div>
            <div className="text-[11px] text-amber-400 font-mono">
              Status: {data.verdict.replace(/_/g, ' ')}
            </div>
          </div>
          <div className="shrink-0 pl-2">
            <ReadinessGauge score={data.readinessScore} verdict={data.verdict} size={76} />
          </div>
        </div>

        {/* Card 2: Active Risks */}
        <div
          onClick={() => onNavigate('risk-explorer')}
          className="p-5 bg-sentinel-900 border border-slate-800 hover:border-slate-700 rounded-xl flex flex-col justify-between min-h-[140px] cursor-pointer transition-all group shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-slate-400">Active Risks</span>
            <AlertOctagon className="w-4 h-4 text-rose-400" />
          </div>
          <div className="my-1 text-3xl font-extrabold font-mono text-slate-100 group-hover:text-cyan-300 transition-colors">
            {data.activeRisksCount}
          </div>
          <div className="text-[11px] text-rose-400 font-mono flex items-center gap-1">
            <span>{data.criticalBlockersCount} Confirmed Blockers</span>
          </div>
        </div>

        {/* Card 3: Unresolved Dependencies */}
        <div
          onClick={() => onNavigate('dependency-map')}
          className="p-5 bg-sentinel-900 border border-slate-800 hover:border-slate-700 rounded-xl flex flex-col justify-between min-h-[140px] cursor-pointer transition-all group shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-slate-400">Dependencies</span>
            <Network className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="my-1 text-3xl font-extrabold font-mono text-slate-100 group-hover:text-cyan-300 transition-colors">
            {data.graphSummary.blockersCount}
          </div>
          <div className="text-[11px] text-cyan-400 font-mono">
            {data.graphSummary.totalNodes} Graph Nodes Mapped
          </div>
        </div>

        {/* Card 4: Governance / Ownership */}
        <div
          onClick={() => onNavigate('decision-intel')}
          className="p-5 bg-sentinel-900 border border-slate-800 hover:border-slate-700 rounded-xl flex flex-col justify-between min-h-[140px] cursor-pointer transition-all group shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-slate-400">Ownership Gaps</span>
            <Users className="w-4 h-4 text-amber-400" />
          </div>
          <div className="my-1 text-3xl font-extrabold font-mono text-slate-100 group-hover:text-cyan-300 transition-colors">
            {data.graphSummary.unownedComponentsCount}
          </div>
          <div className="text-[11px] text-amber-400 font-mono truncate">
            Unowned: payment-gateway
          </div>
        </div>
      </div>

      {/* Component Risk Health Distribution Grid */}
      <div className="p-5 bg-sentinel-900 border border-slate-800 rounded-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-mono uppercase text-slate-300 tracking-wider">
              Service Component Risk Posture
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Target Scope: Release 2.8.0
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {componentsHealth.map((comp, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-xl border text-xs min-h-[88px] flex flex-col justify-between ${comp.color}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-slate-200">{comp.name}</span>
                <span className="font-mono text-[10px] uppercase font-bold">{comp.status}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
                <span>Lead: {comp.lead}</span>
                <span className="font-medium">{comp.blockers > 0 ? `${comp.blockers} Blocker` : 'Clear'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content Layout: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): High Priority Risks Table */}
        <div className="lg:col-span-2 p-5 bg-sentinel-900 border border-slate-800 rounded-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">High-Priority Engineering Risks</h2>
              <p className="text-xs text-slate-400">Risks threatening target release 2.8.0 based on real Atlassian data</p>
            </div>
            <button
              onClick={() => onNavigate('risk-explorer')}
              className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              View All ({data.activeRisksCount}) <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {data.topRisks.map(risk => (
              <div
                key={risk.id}
                onClick={() => {
                  onSelectRisk(risk);
                  onNavigate('risk-explorer');
                }}
                className="p-4 bg-slate-950/70 border border-slate-800/80 hover:border-cyan-500/40 rounded-lg cursor-pointer transition-all space-y-2 group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={risk.severity} classification={risk.classification} />
                      <span className="text-xs font-mono text-slate-400">[{risk.category}]</span>
                      <span className="text-xs font-mono text-cyan-400/80">
                        {risk.relatedIssueKeys.join(', ')}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-slate-200 group-hover:text-cyan-300 transition-colors">
                      {risk.title}
                    </div>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Today
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {risk.description}
                </p>

                <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-xs">
                  <div className="text-slate-400">
                    <span className="text-slate-500 font-mono">Affected: </span>
                    <span className="text-slate-300">{risk.affectedComponents.join(', ')}</span>
                  </div>
                  <div className="text-cyan-400 text-xs font-medium flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    Inspect Evidence <ArrowUpRight className="w-3 h-3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: AI Assistant Teaser & Recent Activity */}
        <div className="space-y-6">
          {/* AI Assistant Quick Card */}
          <div className="p-5 bg-gradient-to-br from-slate-900 to-cyan-950/40 border border-cyan-500/30 rounded-xl space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-100">Sentinel AI Investigator</h3>
                <p className="text-[11px] text-cyan-300/80">Context-grounded reasoning engine</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Ask complex release risk questions answered with verified Jira tickets, Confluence ADRs, and dependency chains.
            </p>

            <div className="space-y-2">
              <button
                onClick={() => onNavigate('ai-investigator')}
                className="w-full text-left p-2.5 bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 rounded-lg text-xs text-slate-300 hover:text-cyan-200 transition-colors flex items-center justify-between group"
              >
                <span>"Can we safely release 2.8.0 without auth changes?"</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 shrink-0 ml-1 transition-colors" />
              </button>
              <button
                onClick={() => onNavigate('ai-investigator')}
                className="w-full text-left p-2.5 bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 rounded-lg text-xs text-slate-300 hover:text-cyan-200 transition-colors flex items-center justify-between group"
              >
                <span>"Which unresolved issues block payment integration?"</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 shrink-0 ml-1 transition-colors" />
              </button>
            </div>

            <button
              onClick={() => onNavigate('ai-investigator')}
              className="w-full h-9 flex items-center justify-center bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg text-xs font-bold transition-colors shadow-md shadow-cyan-500/20"
            >
              Open AI Investigator
            </button>
          </div>

          {/* Activity Feed with Filter Tabs */}
          <div className="p-5 bg-sentinel-900 border border-slate-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono uppercase text-slate-400 tracking-wider">Live Engineering Signals</h3>
              <div className="flex items-center gap-1 text-[10px] font-mono">
                <button
                  onClick={() => setActivityFilter('ALL')}
                  className={`px-2 py-1 rounded transition-colors ${activityFilter === 'ALL' ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  All
                </button>
                <button
                  onClick={() => setActivityFilter('RISK_DETECTED')}
                  className={`px-2 py-1 rounded transition-colors ${activityFilter === 'RISK_DETECTED' ? 'bg-rose-500/20 text-rose-300 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  Risks
                </button>
                <button
                  onClick={() => setActivityFilter('POLICY_VIOLATION')}
                  className={`px-2 py-1 rounded transition-colors ${activityFilter === 'POLICY_VIOLATION' ? 'bg-purple-500/20 text-purple-300 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  Policies
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {filteredActivity.map((act, i) => (
                <div key={i} className="flex items-start gap-2.5 text-xs">
                  <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${act.type === 'RISK_DETECTED' ? 'bg-rose-400' : act.type === 'POLICY_VIOLATION' ? 'bg-purple-400' : 'bg-cyan-400'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-300 leading-snug">{act.text}</p>
                    <span className="text-[10px] font-mono text-slate-500 mt-0.5 block">{act.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
