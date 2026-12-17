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
import { Badge, Button, Card, IconButton, PageHeader } from '../components/ui';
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
    <div className="w-full space-y-5">
      {/* Apple Page Header + Toolbar Controls */}
      <PageHeader
        eyebrow="Release Gate Analysis"
        title="What Happens If We Deploy Now?"
        description="Multi-source pre-flight audit across Jira issues, Confluence ADRs, Git pull requests, and the Teamwork Graph."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedRelease}
              onChange={e => setSelectedRelease(e.target.value)}
              aria-label="Target release"
              className="h-9 rounded-[10px] border-0 bg-apple-fill2 px-3 text-[13px] font-medium text-apple-label focus:outline-none focus:ring-2 focus:ring-apple-accent"
            >
              <option value="2.8.0" className="bg-apple-cell">Release 2.8.0 (Active)</option>
              <option value="2.9.0" className="bg-apple-cell">Release 2.9.0 (Planning)</option>
            </select>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                sound.play('tab');
                setShowCabAttestation(true);
              }}
            >
              <ShieldCheck className="w-4 h-4" />
              CAB Attestation
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                sound.play('toggle');
                setShowCompareBaseline(!showCompareBaseline);
              }}
            >
              <GitCompare className="w-4 h-4" />
              {showCompareBaseline ? 'Hide Baseline' : 'Compare v2.7.9'}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyReport}
            >
              {copiedReport ? <Check className="w-4 h-4 text-apple-greenText" /> : <Copy className="w-4 h-4" />}
              {copiedReport ? 'Copied' : 'Export Cert'}
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => onSimulateDeployment(selectedRelease)}
              disabled={isSimulating}
            >
              <Sparkles className="w-4 h-4" />
              {isSimulating ? 'Simulating…' : 'Re-Evaluate Gate'}
            </Button>
          </div>
        }
      />

      {/* Release Baseline Comparison Panel (v2.8.0 vs v2.7.9) */}
      {showCompareBaseline && (
        <Card
          title="Release Baseline Delta: v2.8.0 vs v2.7.9"
          subtitle="Differential analysis between current release candidate and certified production baseline."
          headerActions={
            <Badge tone="rose">
              <TrendingDown className="h-3.5 w-3.5" />
              Net Regression: -47 pts
            </Badge>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3.5 bg-apple-bg2 rounded-[14px] space-y-1">
                <span className="text-[11.5px] font-medium text-apple-label2">Readiness Score</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-bold font-mono text-apple-redText">38</span>
                  <span className="text-[12px] text-apple-label2">vs 85</span>
                </div>
                <span className="text-[11px] font-semibold text-apple-redText block">-47 pts regression</span>
              </div>

              <div className="p-3.5 bg-apple-bg2 rounded-[14px] space-y-1">
                <span className="text-[11.5px] font-medium text-apple-label2">Confirmed Blockers</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-bold font-mono text-apple-redText">2</span>
                  <span className="text-[12px] text-apple-label2">vs 0</span>
                </div>
                <span className="text-[11px] font-semibold text-apple-redText block">+2 critical blockers</span>
              </div>

              <div className="p-3.5 bg-apple-bg2 rounded-[14px] space-y-1">
                <span className="text-[11.5px] font-medium text-apple-label2">Component Ownership</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-bold font-mono text-apple-orangeText">83%</span>
                  <span className="text-[12px] text-apple-label2">vs 100%</span>
                </div>
                <span className="text-[11px] font-semibold text-apple-orangeText block">1 unowned service</span>
              </div>

              <div className="p-3.5 bg-apple-bg2 rounded-[14px] space-y-1">
                <span className="text-[11.5px] font-medium text-apple-label2">ADR Governance</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-bold font-mono text-apple-redText">1 Drift</span>
                  <span className="text-[12px] text-apple-label2">vs 0</span>
                </div>
                <span className="text-[11px] font-semibold text-apple-redText block">ADR-014 in PAY-209</span>
              </div>
            </div>

            <div className="p-3.5 bg-apple-bg2 rounded-[14px]">
              <h4 className="text-[12.5px] font-semibold text-apple-label mb-2">Root Cause Commits Since v2.7.9</h4>
              <ul className="space-y-1.5 text-[12.5px] text-apple-label2">
                <li className="flex items-center justify-between">
                  <span>• <code className="text-apple-label font-semibold">AUTH-104</code> Session Fixation in oauth-handler</span>
                  <span className="font-mono text-[11px]">commit c4e791b</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>• <code className="text-apple-label font-semibold">PAY-209</code> Stripe v3 Webhook Deadlock without idempotency</span>
                  <span className="font-mono text-[11px]">PR-42 merge</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>• <code className="text-apple-label font-semibold">CORE-312</code> Orphan component metadata stripped during refactor</span>
                  <span className="font-mono text-[11px]">commit 8a129d4</span>
                </li>
              </ul>
            </div>
          </div>
        </Card>
      )}

      {/* Interactive What-If Risk Mitigation Sandbox */}
      <Card
        title="Interactive What-If Mitigation Sandbox"
        subtitle="Toggle hypothetical mitigations to simulate score recovery and outage probability in real time."
        headerActions={
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[11px] font-medium text-apple-label2">Simulated Score</div>
              <div className="text-[15px] font-mono font-bold text-apple-accentText tabular-nums">
                {simulatedScore}/100{' '}
                <span className="text-[12px] font-normal text-apple-label2">
                  ({pointsRecovered > 0 ? `+${pointsRecovered} pts` : 'Baseline'})
                </span>
              </div>
            </div>
            {pointsRecovered > 0 && (
              <Button variant="ghost" size="sm" onClick={resetWhatIf}>
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </Button>
            )}
          </div>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {whatIfItems.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleWhatIf(item.id)}
              className={`p-3.5 rounded-[14px] border text-left transition-all flex items-start gap-3 ${
                item.checked
                  ? 'bg-[#34c759]/12 border-[#34c759]/40'
                  : 'bg-apple-bg2 border-transparent hover:bg-apple-fill2'
              }`}
            >
              <input
                type="checkbox"
                checked={item.checked}
                readOnly
                className="mt-0.5 h-4 w-4 rounded accent-apple-accent pointer-events-none"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[11px] text-apple-accentText font-bold">{item.key}</span>
                  <span className={`font-mono text-[11px] font-bold ${item.checked ? 'text-apple-greenText' : 'text-apple-label2'}`}>
                    +{item.points} pts
                  </span>
                </div>
                <div className="text-[12.5px] font-medium text-apple-label mt-0.5 leading-snug">{item.label}</div>
              </div>
            </button>
          ))}
        </div>
      </Card>

      {/* Main Analysis Card Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column (5 Cols): Dynamic Gauge & Deductive Breakdown */}
        <Card className="lg:col-span-5" bodyClassName="space-y-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-apple-label2">
                {pointsRecovered > 0 ? 'Simulated Readiness' : 'Evaluated Readiness'}
              </span>
              {pointsRecovered > 0 && (
                <Badge tone="emerald">+{pointsRecovered} pts simulated</Badge>
              )}
            </div>
            <div className="mt-4 flex justify-center">
              <ReadinessGauge score={simulatedScore} verdict={simulatedVerdict} size={156} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 bg-apple-bg2 rounded-[14px]">
              <div className="text-[11px] font-semibold uppercase text-apple-label2">Outage Probability</div>
              <div className={`mt-1 text-lg font-mono font-bold ${simulatedFailureProbability > 50 ? 'text-apple-redText' : simulatedFailureProbability > 20 ? 'text-apple-orangeText' : 'text-apple-greenText'}`}>
                {simulatedFailureProbability}%
              </div>
              <div className="text-[11px] text-apple-label2">Based on active blockers</div>
            </div>

            <div className="p-3.5 bg-apple-bg2 rounded-[14px]">
              <div className="text-[11px] font-semibold uppercase text-apple-label2">Rollback Window</div>
              <div className="mt-1 text-lg font-mono font-bold text-apple-accentText">
                ~{simulatedRollbackHours} hrs
              </div>
              <div className="text-[11px] text-apple-label2">Cascade blast recovery</div>
            </div>
          </div>

          {/* Transparent Score Calculation Model */}
          <div className="space-y-2.5 pt-4 border-t border-apple-separator">
            <div className="flex items-center justify-between">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-apple-label2">
                Deductive Breakdown
              </h3>
              <span className="text-[11.5px] font-medium text-apple-accentText">Formula-Grounded</span>
            </div>

            <div className="space-y-2 text-[12.5px]">
              <div className="flex items-center justify-between p-2.5 bg-apple-bg2 rounded-[10px]">
                <span className="text-apple-label font-medium">Base Score</span>
                <span className="font-mono font-bold text-apple-greenText">+100 pts</span>
              </div>

              {report.scoreBreakdown.deductions.map((ded, i) => {
                const isMitigated = whatIfItems.some(
                  w => w.checked && ded.evidenceKeys.includes(w.key)
                );

                return (
                  <div
                    key={i}
                    className={`p-2.5 rounded-[10px] transition-colors space-y-1 ${
                      isMitigated ? 'bg-[#34c759]/10 opacity-75' : 'bg-apple-bg2'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`font-semibold ${isMitigated ? 'line-through text-apple-label2' : 'text-apple-label'}`}>
                        {ded.category}
                      </span>
                      {isMitigated ? (
                        <span className="font-mono font-bold text-apple-greenText text-[11.5px]">
                          MITIGATED (+{Math.abs(ded.points)} pts)
                        </span>
                      ) : (
                        <span className="font-mono font-bold text-apple-redText">{ded.points} pts</span>
                      )}
                    </div>
                    <div className="text-[11.5px] text-apple-label2 flex items-center justify-between gap-2">
                      <span className={isMitigated ? 'line-through' : ''}>{ded.reason}</span>
                      <span className="font-mono text-apple-accentText shrink-0">{ded.evidenceKeys.join(', ')}</span>
                    </div>
                  </div>
                );
              })}

              <div className="flex items-center justify-between p-3 bg-apple-fill2 rounded-[10px] font-semibold">
                <span className="text-apple-label">Simulated Readiness Score</span>
                <span className={`font-mono text-[15px] ${simulatedScore >= 80 ? 'text-apple-greenText' : simulatedScore >= 65 ? 'text-apple-orangeText' : 'text-apple-redText'}`}>
                  {simulatedScore} / 100
                </span>
              </div>
            </div>
          </div>

          <div className="p-3.5 bg-apple-bg2 rounded-[14px] space-y-1">
            <div className="text-[11.5px] font-semibold text-apple-label flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-apple-accentText" />
              <span>Assessment Scope &amp; Governance Rules</span>
            </div>
            {report.limitations.map((lim, idx) => (
              <p key={idx} className="text-[12px] text-apple-label2 leading-normal">
                • {lim}
              </p>
            ))}
          </div>
        </Card>

        {/* Right Column (7 Cols): Tabbed Failure Modes, Blast Radius & Audit Trail */}
        <Card className="lg:col-span-7" bodyClassName="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-apple-separator">
            <div className="apple-segmented w-full sm:w-auto overflow-x-auto" role="group" aria-label="Failure analysis views">
              <button
                type="button"
                aria-pressed={activeTab === 'FAILURES'}
                onClick={() => setActiveTab('FAILURES')}
                className="apple-segmented-btn flex items-center gap-1.5"
              >
                <AlertOctagon className="w-3.5 h-3.5" />
                Failure Modes
              </button>
              <button
                type="button"
                aria-pressed={activeTab === 'BLAST_RADIUS'}
                onClick={() => setActiveTab('BLAST_RADIUS')}
                className="apple-segmented-btn flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5" />
                Impact Matrix
              </button>
              <button
                type="button"
                aria-pressed={activeTab === 'TIMELINE'}
                onClick={() => setActiveTab('TIMELINE')}
                className="apple-segmented-btn flex items-center gap-1.5"
              >
                <Clock className="w-3.5 h-3.5" />
                Timeline
              </button>
            </div>
          </div>

          {activeTab === 'FAILURES' && (
            <div className="space-y-3">
              <div className="p-4 bg-[#ff3b30]/8 border border-[#ff3b30]/20 rounded-[14px] space-y-1.5">
                <div className="font-semibold text-apple-label flex items-center justify-between text-[14px]">
                  <span>1. Authentication Token Outage under High Load</span>
                  <Badge tone="rose">High Blast Radius</Badge>
                </div>
                <p className="text-[13px] text-apple-label2 leading-relaxed">
                  AUTH-104 contains an unresolved race condition. Under production load (&gt;2,000 req/sec),
                  tokens fail validation intermittently, causing 401 Unauthorized errors across all microservices.
                </p>
                <div className="pt-1 font-mono text-[11.5px] text-apple-redText">
                  Downstream Impact: PAY-209, API Gateway, Mobile App
                </div>
              </div>

              <div className="p-4 bg-[#ff3b30]/8 border border-[#ff3b30]/20 rounded-[14px] space-y-1.5">
                <div className="font-semibold text-apple-label flex items-center justify-between text-[14px]">
                  <span>2. Payment Checkout Timeouts Cascading</span>
                  <Badge tone="rose">Revenue Critical</Badge>
                </div>
                <p className="text-[13px] text-apple-label2 leading-relaxed">
                  PAY-209 depends directly on AUTH-104 for multi-currency user identity. Because AUTH-104 is unready,
                  checkout initiation calls will time out, resulting in abandoned shopping carts.
                </p>
                <div className="pt-1 font-mono text-[11.5px] text-apple-redText">
                  Revenue Risk: Estimated $14,000/hr in dropped transactions
                </div>
              </div>

              <div className="p-4 bg-[#ff9500]/10 border border-[#ff9500]/25 rounded-[14px] space-y-1.5">
                <div className="font-semibold text-apple-label flex items-center justify-between text-[14px]">
                  <span>3. Incident Response Delayed: Unowned Component</span>
                  <Badge tone="amber">Operational Risk</Badge>
                </div>
                <p className="text-[13px] text-apple-label2 leading-relaxed">
                  Component payment-gateway lacks an assigned component lead. In the event of an outage,
                  automated PagerDuty on-call escalation cannot route pages to a responsible engineer.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'BLAST_RADIUS' && (
            <div className="space-y-3">
              <div className="p-4 bg-apple-bg2 rounded-[14px] space-y-2.5">
                <div className="flex items-center justify-between font-mono text-[12px] text-apple-label">
                  <span>Primary Blocker Root: AUTH-104 (Auth Service)</span>
                  <Badge tone="rose">CRITICAL</Badge>
                </div>
                <div className="pl-4 border-l-2 border-[#ff3b30]/40 space-y-2 text-[12.5px] text-apple-label2">
                  <div className="flex items-center justify-between">
                    <span>↳ PAY-209 (Payment Gateway Service)</span>
                    <span className="font-mono text-apple-redText font-semibold">Direct Block</span>
                  </div>
                  <div className="pl-4 border-l-2 border-[#ff9500]/40 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span>↳ CORE-312 (Billing Core DB Pool)</span>
                      <span className="font-mono text-apple-orangeText">Cascading Timeout</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>↳ QA-88 (E2E Smoke Verification)</span>
                      <span className="font-mono text-apple-orangeText">Untested Pipeline</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-apple-bg2 rounded-[14px] space-y-2">
                <div className="flex items-center justify-between font-mono text-[12px] text-apple-label">
                  <span>Architecture Drift: ADR-014 Violation</span>
                  <Badge tone="violet">Security Mandate</Badge>
                </div>
                <p className="text-[13px] text-apple-label2 leading-relaxed">
                  PR #42 in <code className="text-apple-accentText font-mono">atlas-auth-service</code> implements legacy Bearer tokens,
                  violating OAuth 2.0 PKCE compliance.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'TIMELINE' && (
            <div className="space-y-2.5">
              {report.timeline.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3 bg-apple-bg2 rounded-[12px]">
                  <div className="mt-0.5">
                    {item.status === 'PASS' && <CheckCircle2 className="w-4 h-4 text-apple-greenText" />}
                    {item.status === 'WARN' && <AlertOctagon className="w-4 h-4 text-apple-orangeText" />}
                    {item.status === 'FAIL' && <XCircle className="w-4 h-4 text-apple-redText" />}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[12.5px] font-semibold text-apple-label">{item.stage}</span>
                      <span className="text-[11px] font-mono text-apple-label2">{item.timestamp.slice(11, 19)}</span>
                    </div>
                    <p className="text-[12.5px] text-apple-label2 mt-0.5">{item.finding}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Suggested Action Plan */}
      <Card
        title="Release Gate Mitigation Plan"
        subtitle="Complete these workflows before reassessing release readiness."
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {report.suggestedActions.map((act) => (
            <div
              key={act.id}
              className="p-4 bg-apple-bg2 rounded-[14px] flex flex-col justify-between space-y-3"
            >
              <div>
                <span className="text-[11px] font-mono font-semibold text-apple-accentText uppercase tracking-wider">{act.actionType}</span>
                <h4 className="text-[14px] font-semibold text-apple-label mt-1">{act.title}</h4>
                <p className="text-[12.5px] text-apple-label2 mt-1 leading-relaxed">{act.description}</p>
              </div>

              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => onStageAction(act)}
              >
                Stage Mitigation
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
        </div>
      </Card>

      {/* CAB Compliance Attestation Modal */}
      {showCabAttestation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cab-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowCabAttestation(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-[22px] border border-apple-separator bg-apple-cell p-6 shadow-apple-sheet space-y-5 animate-sheet-in"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-[12px] bg-[#007aff]/12 p-2.5 text-apple-accentText">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="cab-title" className="text-[17px] font-semibold text-apple-label">
                    Change Advisory Board (CAB) Attestation Pack
                  </h3>
                  <p className="text-[13px] text-apple-label2">
                    Automated governance audit trail for Release Candidate v{selectedRelease}
                  </p>
                </div>
              </div>
              <IconButton
                icon={<X className="h-4 w-4" />}
                label="Close"
                onClick={() => setShowCabAttestation(false)}
              />
            </div>

            <div className="rounded-[14px] bg-apple-bg2 p-4 font-mono text-[12px] space-y-2 text-apple-label">
              <div className="flex justify-between border-b border-apple-separator pb-1.5">
                <span className="text-apple-label2">Release Target</span>
                <span className="font-semibold">Release Candidate v{selectedRelease}</span>
              </div>
              <div className="flex justify-between border-b border-apple-separator pb-1.5">
                <span className="text-apple-label2">Audit Timestamp</span>
                <span>{new Date(report.generatedAt).toISOString()}</span>
              </div>
              <div className="flex justify-between border-b border-apple-separator pb-1.5">
                <span className="text-apple-label2">Manifest SHA256</span>
                <span className="text-apple-accentText">7f8c92a10b4de76c128509e51c89f2a44b1d6e7f8a9</span>
              </div>
              <div className="flex justify-between">
                <span className="text-apple-label2">Evaluation Verdict</span>
                <span className="text-apple-redText font-bold">REJECTED (GATE_FAILED: {report.readinessScore}/100)</span>
              </div>
            </div>

            <div>
              <h4 className="text-[12px] font-semibold text-apple-label2 uppercase tracking-wider mb-2.5">
                Mandatory Governance Gate Checks
              </h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between rounded-[12px] bg-[#ff3b30]/10 px-4 py-2.5 text-[13px]">
                  <span className="text-apple-label font-medium">1. Zero Unresolved Critical Blockers (SOX ITGC CC7.1)</span>
                  <Badge tone="rose">FAIL (2 Active)</Badge>
                </div>
                <div className="flex items-center justify-between rounded-[12px] bg-[#ff3b30]/10 px-4 py-2.5 text-[13px]">
                  <span className="text-apple-label font-medium">2. Architectural Conformance (ISO 27001 A.14.2)</span>
                  <Badge tone="rose">FAIL (1 ADR Drift)</Badge>
                </div>
                <div className="flex items-center justify-between rounded-[12px] bg-[#ff9500]/10 px-4 py-2.5 text-[13px]">
                  <span className="text-apple-label font-medium">3. Service Component Ownership (Atlassian Compass)</span>
                  <Badge tone="amber">WARN (83% Assigned)</Badge>
                </div>
                <div className="flex items-center justify-between rounded-[12px] bg-[#34c759]/10 px-4 py-2.5 text-[13px]">
                  <span className="text-apple-label font-medium">4. Critical Path Circularity Free (DAG Acyclicity)</span>
                  <Badge tone="emerald">PASS (0 Cycles)</Badge>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-apple-separator">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  sound.play('click');
                  handleCopyReport();
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Audit Markdown
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowCabAttestation(false)}
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
