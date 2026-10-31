import React from 'react';
import {
  AlertOctagon,
  ShieldCheck,
  Network,
  Users,
  ArrowUpRight,
  Sparkles,
  Clock,
  ExternalLink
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
}

export const CommandCenter: React.FC<CommandCenterProps> = ({
  data,
  onNavigate,
  onSelectRisk
}) => {
  if (!data) return <div className="p-8 text-center text-slate-400">Loading Sentinel Command Center...</div>;

  return (
    <div className="space-y-6">
      {/* Top Banner Alert if elevated risk */}
      {data.readinessScore < 65 && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-rose-500/20 text-rose-400">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-rose-200">
                Release 2.8.0 Deployment Gate: ELEVATED RISK
              </div>
              <div className="text-xs text-rose-300/80">
                {data.criticalBlockersCount} confirmed blockers and {data.graphSummary.unownedComponentsCount} unowned components detected. Do not deploy without review.
              </div>
            </div>
          </div>
          <button
            onClick={() => onNavigate('release-guardian')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold shadow-md shadow-rose-950 transition-colors"
          >
            Investigate Gate
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Card 1: Readiness Score */}
        <div className="p-5 bg-sentinel-900 border border-slate-800 rounded-xl flex items-center justify-between">
          <div>
            <div className="text-xs font-mono uppercase text-slate-400">Release Readiness</div>
            <div className="mt-2 text-3xl font-extrabold font-mono text-slate-100">
              {data.readinessScore}<span className="text-sm text-slate-500">/100</span>
            </div>
            <div className="mt-1 text-[11px] text-amber-400 font-mono">
              Status: {data.verdict.replace(/_/g, ' ')}
            </div>
          </div>
          <ReadinessGauge score={data.readinessScore} verdict={data.verdict} size={76} />
        </div>

        {/* Card 2: Active Risks */}
        <div
          onClick={() => onNavigate('risk-explorer')}
          className="p-5 bg-sentinel-900 border border-slate-800 hover:border-slate-700 rounded-xl cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-slate-400">Active Risks</span>
            <AlertOctagon className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 text-3xl font-extrabold font-mono text-slate-100 group-hover:text-cyan-300 transition-colors">
            {data.activeRisksCount}
          </div>
          <div className="mt-1 text-[11px] text-rose-400 font-mono flex items-center gap-1">
            <span>{data.criticalBlockersCount} Confirmed Blockers</span>
          </div>
        </div>

        {/* Card 3: Unresolved Dependencies */}
        <div
          onClick={() => onNavigate('dependency-map')}
          className="p-5 bg-sentinel-900 border border-slate-800 hover:border-slate-700 rounded-xl cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-slate-400">Dependencies</span>
            <Network className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2 text-3xl font-extrabold font-mono text-slate-100 group-hover:text-cyan-300 transition-colors">
            {data.graphSummary.blockersCount}
          </div>
          <div className="mt-1 text-[11px] text-cyan-400 font-mono">
            {data.graphSummary.totalNodes} Graph Nodes Mapped
          </div>
        </div>

        {/* Card 4: Governance / Ownership */}
        <div
          onClick={() => onNavigate('decision-intel')}
          className="p-5 bg-sentinel-900 border border-slate-800 hover:border-slate-700 rounded-xl cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-slate-400">Ownership Gaps</span>
            <Users className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-3xl font-extrabold font-mono text-slate-100 group-hover:text-cyan-300 transition-colors">
            {data.graphSummary.unownedComponentsCount}
          </div>
          <div className="mt-1 text-[11px] text-amber-400 font-mono">
            Unowned: payment-gateway
          </div>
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
                className="w-full text-left p-2.5 bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 rounded-lg text-xs text-slate-300 hover:text-cyan-200 transition-colors"
              >
                "Can we safely release 2.8.0 without auth changes?"
              </button>
              <button
                onClick={() => onNavigate('ai-investigator')}
                className="w-full text-left p-2.5 bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 rounded-lg text-xs text-slate-300 hover:text-cyan-200 transition-colors"
              >
                "Which unresolved issues block payment integration?"
              </button>
            </div>

            <button
              onClick={() => onNavigate('ai-investigator')}
              className="w-full py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg text-xs font-bold transition-colors"
            >
              Open AI Investigator
            </button>
          </div>

          {/* Activity Feed */}
          <div className="p-5 bg-sentinel-900 border border-slate-800 rounded-xl space-y-3">
            <h3 className="text-xs font-mono uppercase text-slate-400 tracking-wider">Live Engineering Signals</h3>
            <div className="space-y-3">
              {data.recentActivity.map((act, i) => (
                <div key={i} className="flex items-start gap-2.5 text-xs">
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5" />
                  <div className="flex-1">
                    <p className="text-slate-300">{act.text}</p>
                    <span className="text-[10px] font-mono text-slate-500">{act.time}</span>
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
