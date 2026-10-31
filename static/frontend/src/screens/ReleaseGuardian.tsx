import React, { useState } from 'react';
import {
  ShieldAlert,
  Sparkles,
  AlertOctagon,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  ExternalLink,
  ChevronDown,
  Info,
  Layers,
  Flame
} from 'lucide-react';
import { ReleaseReport, RecommendedAction } from '../types';
import { ReadinessGauge } from '../components/ReadinessGauge';
import { SeverityBadge } from '../components/SeverityBadge';
import { ProvenanceBadge } from '../components/ProvenanceBadge';

interface ReleaseGuardianProps {
  report: ReleaseReport | null;
  onSimulateDeployment: (releaseName: string) => Promise<void>;
  onStageAction: (action: RecommendedAction) => void;
  isSimulating: boolean;
}

export const ReleaseGuardian: React.FC<ReleaseGuardianProps> = ({
  report,
  onSimulateDeployment,
  onStageAction,
  isSimulating
}) => {
  const [selectedRelease, setSelectedRelease] = useState('2.8.0');

  if (!report) {
    return <div className="p-8 text-center text-slate-400">Loading Release Guardian...</div>;
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Signature Banner: What Happens If We Deploy Now? */}
      <div className="relative p-6 bg-gradient-to-r from-slate-900 via-sentinel-900 to-rose-950/40 border border-rose-500/40 rounded-2xl shadow-2xl overflow-hidden">
        {/* Glow backdrop */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-wrap items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
              <Flame className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
              SIGNATURE HACKATHON FEATURE
            </div>
            <h1 className="text-2xl font-extrabold text-slate-100 tracking-tight">
              What Happens If We Deploy Now?
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              SENTINEL performs a deep multi-source pre-flight audit across connected Jira issues,
              Confluence ADRs, Git pull requests, and the Teamwork Graph to simulate immediate production risk.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-1.5 flex items-center gap-2 text-xs">
              <span className="text-slate-400 font-mono text-[11px] pl-2">Target:</span>
              <select
                value={selectedRelease}
                onChange={e => setSelectedRelease(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-rose-500"
              >
                <option value="2.8.0">Release 2.8.0 (Active Scope)</option>
                <option value="2.9.0">Release 2.9.0 (Planning)</option>
              </select>
            </div>

            <button
              onClick={() => onSimulateDeployment(selectedRelease)}
              disabled={isSimulating}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-rose-600 via-rose-500 to-rose-600 hover:from-rose-500 hover:to-rose-400 text-white font-bold text-xs rounded-xl shadow-lg shadow-rose-600/30 transition-all transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <Sparkles className="w-4 h-4" />
              {isSimulating ? 'Simulating Deployment...' : 'Re-Evaluate Deployment'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Analysis Card Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (5 Cols): Readiness Gauge & Deductive Breakdown */}
        <div className="lg:col-span-5 bg-sentinel-900 border border-slate-800 rounded-xl p-6 space-y-6">
          <div>
            <div className="text-xs font-mono uppercase text-slate-400">Composite Readiness Assessment</div>
            <div className="mt-4 flex justify-center">
              <ReadinessGauge score={report.readinessScore} verdict={report.verdict} size={150} />
            </div>
          </div>

          {/* Transparent Score Calculation Model */}
          <div className="space-y-3 pt-4 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Transparent Deductive Breakdown
              </h3>
              <span className="text-[11px] font-mono text-cyan-400">Zero Arbitrary %</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 bg-slate-950/80 rounded border border-slate-800/80">
                <span className="text-slate-300 font-mono">Base Readiness Score</span>
                <span className="font-mono font-bold text-emerald-400">+100 pts</span>
              </div>

              {report.scoreBreakdown.deductions.map((ded, i) => (
                <div key={i} className="p-2 bg-slate-950/80 rounded border border-slate-800/80 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300 font-medium">{ded.category}</span>
                    <span className="font-mono font-bold text-rose-400">{ded.points} pts</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono flex items-center justify-between">
                    <span>{ded.reason}</span>
                    <span className="text-cyan-400">{ded.evidenceKeys.join(', ')}</span>
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded border border-slate-700 font-mono font-bold">
                <span className="text-slate-200">Final Evaluated Readiness:</span>
                <span className="text-rose-400 text-sm">{report.readinessScore} / 100</span>
              </div>
            </div>
          </div>

          {/* Limitations Disclaimer */}
          <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-lg space-y-1">
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Info className="w-3 h-3 text-cyan-400" />
              <span>Assessment Scope & Limitations</span>
            </div>
            {report.limitations.map((lim, idx) => (
              <p key={idx} className="text-[11px] text-slate-400 leading-normal">
                • {lim}
              </p>
            ))}
          </div>
        </div>

        {/* Right Column (7 Cols): Predicted Failure Modes & Timeline */}
        <div className="lg:col-span-7 space-y-6">
          {/* Predicted Failure Modes */}
          <div className="p-6 bg-sentinel-900 border border-slate-800 rounded-xl space-y-4">
            <div className="flex items-center gap-2 text-rose-400 font-semibold text-sm">
              <AlertOctagon className="w-4 h-4" />
              <span>Simulated Failure Modes If Shipped Today</span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-lg space-y-1">
                <div className="font-bold text-rose-200 flex items-center justify-between">
                  <span>1. Authentication Token Outage under High Load</span>
                  <span className="font-mono text-[10px] text-rose-400 uppercase">High Blast Radius</span>
                </div>
                <p className="text-rose-300/80 leading-relaxed">
                  AUTH-104 contains an unresolved race condition. Under production load (&gt;2,000 req/sec),
                  tokens fail validation intermittently, causing 401 Unauthorized errors across all microservices.
                </p>
              </div>

              <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-lg space-y-1">
                <div className="font-bold text-rose-200 flex items-center justify-between">
                  <span>2. Payment Checkout Timeouts Cascading</span>
                  <span className="font-mono text-[10px] text-rose-400 uppercase">Revenue Critical</span>
                </div>
                <p className="text-rose-300/80 leading-relaxed">
                  PAY-209 depends directly on AUTH-104 for multi-currency user identity. Because AUTH-104 is unready,
                  checkout initiation calls will time out, resulting in abandoned shopping carts.
                </p>
              </div>

              <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-lg space-y-1">
                <div className="font-bold text-amber-200 flex items-center justify-between">
                  <span>3. Incident Response Delayed: Unowned Component</span>
                  <span className="font-mono text-[10px] text-amber-400 uppercase">Operational Risk</span>
                </div>
                <p className="text-amber-300/80 leading-relaxed">
                  Component payment-gateway lacks an assigned component lead. In the event of an outage,
                  automated PagerDuty on-call escalation cannot route pages to a responsible engineer.
                </p>
              </div>
            </div>
          </div>

          {/* Investigation Timeline */}
          <div className="p-6 bg-sentinel-900 border border-slate-800 rounded-xl space-y-4">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span>Multi-Source Investigation Audit Trail</span>
            </h3>

            <div className="space-y-2.5">
              {report.timeline.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3 p-2.5 bg-slate-950/70 border border-slate-800/80 rounded-lg text-xs">
                  <div className="mt-0.5">
                    {item.status === 'PASS' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                    {item.status === 'WARN' && <AlertOctagon className="w-3.5 h-3.5 text-amber-400" />}
                    {item.status === 'FAIL' && <XCircle className="w-3.5 h-3.5 text-rose-400" />}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-slate-200">{item.stage}</span>
                      <span className="text-[10px] font-mono text-slate-500">{item.timestamp.slice(11, 19)}</span>
                    </div>
                    <p className="text-slate-300 text-[11px] mt-0.5">{item.finding}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Suggested Action Plan */}
      <div className="p-6 bg-sentinel-900 border border-slate-800 rounded-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Release Gate Mitigation Plan</h3>
            <p className="text-xs text-slate-400">Complete these workflows before reassessing release readiness</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {report.suggestedActions.map((act) => (
            <div
              key={act.id}
              className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col justify-between space-y-3"
            >
              <div>
                <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider">{act.actionType}</span>
                <h4 className="text-xs font-bold text-slate-200 mt-1">{act.title}</h4>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{act.description}</p>
              </div>

              <button
                onClick={() => onStageAction(act)}
                className="w-full py-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:border-cyan-500/50 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                Stage Mitigation in Action Center
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
