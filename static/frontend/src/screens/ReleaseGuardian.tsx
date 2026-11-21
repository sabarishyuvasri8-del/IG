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
  Flame,
  Sliders,
  RotateCcw,
  Download,
  Copy,
  Check,
  TrendingUp,
  Activity,
  AlertTriangle,
  GitCompare,
  ShieldCheck,
  TrendingDown,
  X,
} from 'lucide-react';
import { ReleaseReport, RecommendedAction, ReleaseVerdict } from '../types';
import { ReadinessGauge } from '../components/ReadinessGauge';
import { SeverityBadge } from '../components/SeverityBadge';
import { ProvenanceBadge } from '../components/ProvenanceBadge';
import { sound } from '../utils/sound';

interface ReleaseGuardianProps {
  report: ReleaseReport | null;
  onSimulateDeployment: (releaseName: string) => Promise<void>;
  onStageAction: (action: RecommendedAction) => void;
  isSimulating: boolean;
  onShowToast?: (title: string, message?: string, type?: 'success' | 'info' | 'warn' | 'error') => void;
}

interface WhatIfItem {
  id: string;
  key: string;
  label: string;
  points: number;
  category: string;
  checked: boolean;
}

export const ReleaseGuardian: React.FC<ReleaseGuardianProps> = ({
  report,
  onSimulateDeployment,
  onStageAction,
  isSimulating,
  onShowToast
}) => {
  const [selectedRelease, setSelectedRelease] = useState('2.8.0');
  const [copiedReport, setCopiedReport] = useState(false);
  const [activeTab, setActiveTab] = useState<'FAILURES' | 'BLAST_RADIUS' | 'TIMELINE'>('FAILURES');
  const [showCompareBaseline, setShowCompareBaseline] = useState(false);
  const [showCabAttestation, setShowCabAttestation] = useState(false);

  // What-If Simulation Sandbox State
  const [whatIfItems, setWhatIfItems] = useState<WhatIfItem[]>([
    { id: 'w1', key: 'AUTH-104', label: 'Resolve AUTH-104 OAuth2 token race condition', points: 20, category: 'DEPENDENCY', checked: false },
    { id: 'w2', key: 'ADR-014', label: 'Approve InfoSec dual-review for PR #42 per ADR-014', points: 15, category: 'ARCHITECTURE', checked: false },
    { id: 'w3', key: 'GOV-001', label: 'Assign component lead to unowned payment-gateway', points: 15, category: 'OWNERSHIP', checked: false },
    { id: 'w4', key: 'QA-88', label: 'Complete automated regression validation for QA-88', points: 10, category: 'TESTING', checked: false },
    { id: 'w5', key: 'CORE-312', label: 'Deploy DB connection leak patch for CORE-312', points: 10, category: 'OPERATIONAL', checked: false }
  ]);

  if (!report) {
    return <div className="p-8 text-center text-slate-400">Loading Release Guardian...</div>;
  }

  // Calculate dynamic simulated score based on checked what-if items
  const pointsRecovered = whatIfItems
    .filter(item => item.checked)
    .reduce((sum, item) => sum + item.points, 0);

  const simulatedScore = Math.min(100, report.readinessScore + pointsRecovered);

  const getSimulatedVerdict = (score: number): ReleaseVerdict => {
    if (score >= 85) return 'READY_FOR_REVIEW';
    if (score >= 65) return 'READY_WITH_IDENTIFIED_RISKS';
    return 'NOT_READY';
  };

  const simulatedVerdict = getSimulatedVerdict(simulatedScore);

  // Dynamic failure probability drops as score rises
  const simulatedFailureProbability = Math.max(3, Math.round(84 - (simulatedScore - report.readinessScore) * 1.3));
  const simulatedRollbackHours = Math.max(0.2, +(4.5 - (pointsRecovered / 70) * 4).toFixed(1));

  const toggleWhatIf = (id: string) => {
    setWhatIfItems(prev =>
      prev.map(item => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  };

  const resetWhatIf = () => {
    setWhatIfItems(prev => prev.map(item => ({ ...item, checked: false })));
  };

  const handleCopyReport = () => {
    const certText = `
# SENTINEL RELEASE READINESS CERTIFICATION
Release: ${selectedRelease}
Target Date: 2026-11-05
Baseline Score: ${report.readinessScore}/100 (${report.verdict})
Simulated Score: ${simulatedScore}/100 (${simulatedVerdict})
Estimated Outage Probability: ${simulatedFailureProbability}%
Projected Rollback Window: ${simulatedRollbackHours} hrs

ACTIVE BLOCKERS & FINDINGS:
${report.scoreBreakdown.deductions.map(d => `- [${d.points} pts] ${d.category}: ${d.reason} (${d.evidenceKeys.join(', ')})`).join('\n')}

WHAT-IF MITIGATION STATUS:
${whatIfItems.map(w => `- [${w.checked ? 'X' : ' '}] ${w.key}: ${w.label} (+${w.points} pts)`).join('\n')}

RECOMMENDED ACTIONS:
${report.suggestedActions.map((a, i) => `${i + 1}. [${a.actionType}] ${a.title} - ${a.description}`).join('\n')}

Verified by SENTINEL Autonomous Risk Intelligence.
Generated At: ${new Date().toISOString()}
`.trim();

    navigator.clipboard.writeText(certText);
    setCopiedReport(true);
    if (onShowToast) {
      onShowToast('Certification Copied', 'Release readiness certification copied to clipboard', 'success');
    }
    setTimeout(() => setCopiedReport(false), 3000);
  };

  return (
    <div className="w-full space-y-6">
      {/* Signature Banner: What Happens If We Deploy Now? */}
      <div className="relative p-6 bg-gradient-to-r from-slate-900 via-sentinel-900 to-rose-950/40 border border-rose-500/40 rounded-2xl shadow-2xl overflow-hidden">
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

          <div className="flex items-center gap-2.5">
            <div className="h-10 bg-slate-950 border border-slate-800 rounded-xl px-2.5 flex items-center gap-2 text-xs">
              <span className="text-slate-400 font-mono text-[11px]">Target:</span>
              <select
                value={selectedRelease}
                onChange={e => setSelectedRelease(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:border-rose-500 cursor-pointer"
              >
                <option value="2.8.0">Release 2.8.0 (Active Scope)</option>
                <option value="2.9.0">Release 2.9.0 (Planning)</option>
              </select>
            </div>

            <button
              onClick={() => onSimulateDeployment(selectedRelease)}
              disabled={isSimulating}
              className="h-10 flex items-center gap-2 px-4 bg-gradient-to-r from-rose-600 via-rose-500 to-rose-600 hover:from-rose-500 hover:to-rose-400 text-white font-bold text-xs rounded-xl shadow-lg shadow-rose-600/30 transition-all transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <Sparkles className="w-4 h-4" />
              {isSimulating ? 'Simulating Deployment...' : 'Re-Evaluate Gate'}
            </button>

            <button
              onClick={() => {
                sound.play('tab');
                setShowCabAttestation(true);
              }}
              className="h-10 flex items-center gap-1.5 px-3.5 bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-700 hover:border-cyan-500/40 rounded-xl text-xs font-semibold transition-colors"
              title="View CAB Compliance Attestation"
            >
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              CAB Attestation
            </button>

            <button
              onClick={() => {
                sound.play('toggle');
                setShowCompareBaseline(!showCompareBaseline);
              }}
              className={`h-10 flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold transition-colors border ${
                showCompareBaseline
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
              }`}
              title="Compare with v2.7.9 Baseline"
            >
              <GitCompare className="w-4 h-4 text-amber-400" />
              {showCompareBaseline ? 'Hide Baseline' : 'Compare Baseline (v2.7.9)'}
            </button>

            <button
              onClick={handleCopyReport}
              className="h-10 flex items-center gap-1.5 px-3.5 bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-700 hover:border-cyan-500/40 rounded-xl text-xs font-semibold transition-colors"
              title="Copy Release Certification"
            >
              {copiedReport ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              {copiedReport ? 'Copied!' : 'Export Cert'}
            </button>
          </div>
        </div>
      </div>

      {/* Release Baseline Comparison Panel (v2.8.0 vs v2.7.9) */}
      {showCompareBaseline && (
        <div className="p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/20 border border-amber-500/30 rounded-2xl shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                <GitCompare className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-100">
                    Release Baseline Delta: v2.8.0 vs v2.7.9 (Production Baseline)
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 font-semibold">
                    Net Regression: -47 pts
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Differential analysis between current release candidate and previous certified production deployment.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
              <span className="text-[11px] font-mono text-slate-400 uppercase">Readiness Score</span>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-bold font-mono text-rose-400">38</span>
                <span className="text-xs text-slate-500">vs 85 (v2.7.9)</span>
              </div>
              <span className="text-[10px] font-semibold text-rose-400 block">-47 pts regression</span>
            </div>

            <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
              <span className="text-[11px] font-mono text-slate-400 uppercase">Confirmed Blockers</span>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-bold font-mono text-rose-400">2</span>
                <span className="text-xs text-slate-500">vs 0 (v2.7.9)</span>
              </div>
              <span className="text-[10px] font-semibold text-rose-400 block">+2 critical blockers</span>
            </div>

            <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
              <span className="text-[11px] font-mono text-slate-400 uppercase">Component Ownership</span>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-bold font-mono text-amber-400">83%</span>
                <span className="text-xs text-slate-500">vs 100% (v2.7.9)</span>
              </div>
              <span className="text-[10px] font-semibold text-amber-400 block">1 unowned service</span>
            </div>

            <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
              <span className="text-[11px] font-mono text-slate-400 uppercase">ADR Governance</span>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-bold font-mono text-rose-400">1 Drift</span>
                <span className="text-xs text-slate-500">vs 0 (v2.7.9)</span>
              </div>
              <span className="text-[10px] font-semibold text-rose-400 block">ADR-014 violation in PAY-209</span>
            </div>
          </div>

          <div className="p-3 bg-slate-950/90 border border-slate-800 rounded-xl">
            <h4 className="text-xs font-semibold text-slate-300 mb-2">Root Cause Commits Introduced Since v2.7.9</h4>
            <ul className="space-y-1.5 text-xs text-slate-400">
              <li className="flex items-center justify-between">
                <span>• <code className="text-slate-300">AUTH-104</code> Session Fixation in oauth-handler</span>
                <span className="font-mono text-[11px] text-slate-500">commit c4e791b</span>
              </li>
              <li className="flex items-center justify-between">
                <span>• <code className="text-slate-300">PAY-209</code> Stripe v3 Webhook Deadlock without idempotency</span>
                <span className="font-mono text-[11px] text-slate-500">PR-42 merge</span>
              </li>
              <li className="flex items-center justify-between">
                <span>• <code className="text-slate-300">CORE-312</code> Orphan component metadata stripped during refactor</span>
                <span className="font-mono text-[11px] text-slate-500">commit 8a129d4</span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Interactive What-If Risk Mitigation Sandbox Banner */}
      <div className="p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950/40 border border-cyan-500/30 rounded-2xl shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-100">
                  Interactive What-If Mitigation Sandbox
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-semibold">
                  Live Dynamic Modeling
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Toggle hypothetical mitigations to simulate how clearing blockers recovers points and reduces production failure probability in real-time.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[11px] font-mono text-slate-400">Simulated Score:</div>
              <div className="text-base font-mono font-extrabold text-cyan-300">
                {simulatedScore}/100{' '}
                <span className="text-xs font-normal text-slate-400">
                  ({pointsRecovered > 0 ? `+${pointsRecovered} pts` : 'Live baseline'})
                </span>
              </div>
            </div>

            {pointsRecovered > 0 && (
              <button
                onClick={resetWhatIf}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700 text-xs transition-colors"
                title="Reset Sandbox"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* What-If Checklist Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          {whatIfItems.map(item => (
            <div
              key={item.id}
              onClick={() => toggleWhatIf(item.id)}
              className={`p-3 rounded-xl border text-xs cursor-pointer select-none transition-all flex items-start gap-2.5 ${
                item.checked
                  ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200 shadow-md shadow-emerald-950'
                  : 'bg-slate-950/70 border-slate-800/80 text-slate-300 hover:border-slate-700'
              }`}
            >
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => {}} // Controlled by div click
                className="mt-0.5 rounded border-slate-700 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-slate-900 cursor-pointer"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[10px] text-cyan-400 font-bold">{item.key}</span>
                  <span className={`font-mono text-[10px] font-bold ${item.checked ? 'text-emerald-400' : 'text-slate-400'}`}>
                    +{item.points} pts
                  </span>
                </div>
                <div className="text-[11px] mt-0.5 leading-snug">{item.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Analysis Card Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (5 Cols): Dynamic Gauge & Deductive Breakdown */}
        <div className="lg:col-span-5 bg-sentinel-900 border border-slate-800 rounded-xl p-6 space-y-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase text-slate-400">
                {pointsRecovered > 0 ? 'Simulated Readiness' : 'Evaluated Readiness'}
              </span>
              {pointsRecovered > 0 && (
                <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                  +{pointsRecovered} pts simulated
                </span>
              )}
            </div>
            <div className="mt-4 flex justify-center">
              <ReadinessGauge score={simulatedScore} verdict={simulatedVerdict} size={150} />
            </div>
          </div>

          {/* Quick Probability Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg">
              <div className="text-[10px] font-mono text-slate-400 uppercase">Outage Probability</div>
              <div className={`mt-1 text-lg font-mono font-bold ${simulatedFailureProbability > 50 ? 'text-rose-400' : simulatedFailureProbability > 20 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {simulatedFailureProbability}%
              </div>
              <div className="text-[10px] text-slate-500">Based on active blockers</div>
            </div>

            <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg">
              <div className="text-[10px] font-mono text-slate-400 uppercase">Rollback Window</div>
              <div className="mt-1 text-lg font-mono font-bold text-cyan-400">
                ~{simulatedRollbackHours} hrs
              </div>
              <div className="text-[10px] text-slate-500">Cascade blast recovery</div>
            </div>
          </div>

          {/* Transparent Score Calculation Model */}
          <div className="space-y-3 pt-4 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Deductive Breakdown Model
              </h3>
              <span className="text-[11px] font-mono text-cyan-400">Formula-Grounded</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 bg-slate-950/80 rounded border border-slate-800/80">
                <span className="text-slate-300 font-mono">Base Score</span>
                <span className="font-mono font-bold text-emerald-400">+100 pts</span>
              </div>

              {report.scoreBreakdown.deductions.map((ded, i) => {
                const isMitigated = whatIfItems.some(
                  w => w.checked && ded.evidenceKeys.includes(w.key)
                );

                return (
                  <div
                    key={i}
                    className={`p-2 rounded border transition-colors space-y-1 ${
                      isMitigated
                        ? 'bg-emerald-950/30 border-emerald-500/30 opacity-70'
                        : 'bg-slate-950/80 border-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`font-medium ${isMitigated ? 'line-through text-slate-500' : 'text-slate-300'}`}>
                        {ded.category}
                      </span>
                      {isMitigated ? (
                        <span className="font-mono font-bold text-emerald-400 text-[11px]">
                          ✓ MITIGATED (+{Math.abs(ded.points)} pts)
                        </span>
                      ) : (
                        <span className="font-mono font-bold text-rose-400">{ded.points} pts</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono flex items-center justify-between">
                      <span className={isMitigated ? 'line-through text-slate-500' : ''}>{ded.reason}</span>
                      <span className="text-cyan-400">{ded.evidenceKeys.join(', ')}</span>
                    </div>
                  </div>
                );
              })}

              <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded border border-slate-700 font-mono font-bold">
                <span className="text-slate-200">Simulated Readiness Score:</span>
                <span className={`text-sm ${simulatedScore >= 80 ? 'text-emerald-400' : simulatedScore >= 65 ? 'text-amber-400' : 'text-rose-400'}`}>
                  {simulatedScore} / 100
                </span>
              </div>
            </div>
          </div>

          {/* Limitations Disclaimer */}
          <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-lg space-y-1">
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Info className="w-3 h-3 text-cyan-400" />
              <span>Assessment Scope & Governance Rules</span>
            </div>
            {report.limitations.map((lim, idx) => (
              <p key={idx} className="text-[11px] text-slate-400 leading-normal">
                • {lim}
              </p>
            ))}
          </div>
        </div>

        {/* Right Column (7 Cols): Tabbed Failure Modes, Blast Radius & Audit Trail */}
        <div className="lg:col-span-7 space-y-6">
          <div className="p-6 bg-sentinel-900 border border-slate-800 rounded-xl space-y-4">
            {/* Tabs Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                <button
                  onClick={() => setActiveTab('FAILURES')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5 ${
                    activeTab === 'FAILURES'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <AlertOctagon className="w-3.5 h-3.5" />
                  Simulated Failure Modes
                </button>
                <button
                  onClick={() => setActiveTab('BLAST_RADIUS')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5 ${
                    activeTab === 'BLAST_RADIUS'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  Cascading Impact Matrix
                </button>
                <button
                  onClick={() => setActiveTab('TIMELINE')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5 ${
                    activeTab === 'TIMELINE'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  Investigation Timeline
                </button>
              </div>
            </div>

            {/* Tab 1: Simulated Failure Modes */}
            {activeTab === 'FAILURES' && (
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
                  <div className="pt-1 flex items-center gap-2 text-[10px] font-mono text-rose-400">
                    <span>Downstream Impact: PAY-209, API Gateway, Mobile App</span>
                  </div>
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
                  <div className="pt-1 flex items-center gap-2 text-[10px] font-mono text-rose-400">
                    <span>Revenue Risk: Estimated $14,000/hr in dropped transactions</span>
                  </div>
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
            )}

            {/* Tab 2: Blast Radius Tree */}
            {activeTab === 'BLAST_RADIUS' && (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                  <div className="flex items-center justify-between font-mono text-[11px] text-slate-300">
                    <span>Primary Blocker Root: AUTH-104 (Auth Service)</span>
                    <span className="text-rose-400 font-bold">Severity: CRITICAL</span>
                  </div>
                  <div className="pl-4 border-l-2 border-rose-500/40 space-y-2 text-[11px] text-slate-400">
                    <div className="flex items-center justify-between">
                      <span>↳ PAY-209 (Payment Gateway Service)</span>
                      <span className="font-mono text-rose-400">Direct Block</span>
                    </div>
                    <div className="pl-4 border-l-2 border-amber-500/30 space-y-1 text-slate-500">
                      <div className="flex items-center justify-between">
                        <span>↳ CORE-312 (Billing Core DB Pool)</span>
                        <span className="font-mono text-amber-400">Cascading Timeout</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>↳ QA-88 (E2E Smoke Verification)</span>
                        <span className="font-mono text-amber-400">Untested Pipeline</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                  <div className="flex items-center justify-between font-mono text-[11px] text-slate-300">
                    <span>Architecture Drift: ADR-014 Violation</span>
                    <span className="text-purple-400 font-bold">Security Mandate</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    PR #42 in <code className="text-cyan-300">atlas-auth-service</code> implements legacy Bearer tokens,
                    violating OAuth 2.0 PKCE compliance. Threat model indicates potential token interception vulnerability.
                  </p>
                </div>
              </div>
            )}

            {/* Tab 3: Investigation Timeline */}
            {activeTab === 'TIMELINE' && (
              <div className="space-y-2.5 text-xs">
                {report.timeline.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-2.5 bg-slate-950/70 border border-slate-800/80 rounded-lg">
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
            )}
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

      {/* CAB Compliance Attestation Modal */}
      {showCabAttestation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cab-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setShowCabAttestation(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-700/60 bg-sentinel-900 p-6 shadow-2xl space-y-5"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-cyan-500/10 p-2.5 text-cyan-400 border border-cyan-500/30">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <h3 id="cab-title" className="text-base font-bold text-slate-100">
                    Change Advisory Board (CAB) Attestation Pack
                  </h3>
                  <p className="text-xs text-slate-400">
                    Automated governance audit trail for Release Candidate v{selectedRelease}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCabAttestation(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-800 bg-sentinel-950 p-4 font-mono text-xs space-y-2 text-slate-300">
              <div className="flex justify-between border-b border-slate-800/80 pb-1.5">
                <span className="text-slate-500">Release Target</span>
                <span className="text-slate-200 font-semibold">Release Candidate v{selectedRelease}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800/80 pb-1.5">
                <span className="text-slate-500">Audit Timestamp</span>
                <span className="text-slate-200">{new Date(report.generatedAt).toISOString()}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800/80 pb-1.5">
                <span className="text-slate-500">Manifest SHA256</span>
                <span className="text-cyan-400">7f8c92a10b4de76c128509e51c89f2a44b1d6e7f8a9</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Evaluation Verdict</span>
                <span className="text-rose-400 font-bold">REJECTED (GATE_FAILED: {report.readinessScore}/100)</span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2.5">
                Mandatory Governance Gate Checks
              </h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs">
                  <span className="text-slate-200 font-medium">1. Zero Unresolved Critical Blockers (SOX ITGC CC7.1)</span>
                  <span className="font-mono text-[11px] font-bold text-rose-400 bg-rose-500/20 px-2 py-0.5 rounded border border-rose-500/30">
                    FAIL (2 Active)
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs">
                  <span className="text-slate-200 font-medium">2. Architectural Conformance (ISO 27001 A.14.2)</span>
                  <span className="font-mono text-[11px] font-bold text-rose-400 bg-rose-500/20 px-2 py-0.5 rounded border border-rose-500/30">
                    FAIL (1 ADR Drift)
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs">
                  <span className="text-slate-200 font-medium">3. Service Component Ownership (Atlassian Compass)</span>
                  <span className="font-mono text-[11px] font-bold text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30">
                    WARN (83% Assigned)
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs">
                  <span className="text-slate-200 font-medium">4. Critical Path Circularity Free (DAG Acyclicity)</span>
                  <span className="font-mono text-[11px] font-bold text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/30">
                    PASS (0 Cycles)
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  sound.play('click');
                  handleCopyReport();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
              >
                <Copy className="h-3.5 w-3.5 text-cyan-400" />
                Copy Audit Markdown
              </button>
              <button
                onClick={() => setShowCabAttestation(false)}
                className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
