import React, { useState } from 'react';
import {
  BookOpen,
  Search,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
  Clock,
  Layers,
  FileText,
  ArrowRight,
  GitPullRequest,
  Check,
  X
} from 'lucide-react';
import { ArchitectureDecision } from '../types';
import { ProvenanceBadge } from '../components/ProvenanceBadge';

interface DecisionIntelProps {
  decisions: ArchitectureDecision[];
  onInspectViolation?: (issueKey: string) => void;
  onStageRemediation?: (decision: ArchitectureDecision) => void;
}

export const DecisionIntel: React.FC<DecisionIntelProps> = ({
  decisions,
  onInspectViolation,
  onStageRemediation
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [activeTab, setActiveTab] = useState<'ALL' | 'CONFLICTS'>('ALL');
  const [selectedConflictDecision, setSelectedConflictDecision] = useState<ArchitectureDecision | null>(null);

  const filteredDecisions = decisions.filter(d => {
    const matchSearch =
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      d.key.toLowerCase().includes(search.toLowerCase()) ||
      d.governedComponents.some(c => c.toLowerCase().includes(search.toLowerCase()));

    const matchStatus = statusFilter === 'ALL' || d.status === statusFilter;
    const matchConflicts = activeTab === 'ALL' || (d.violatingIssues && d.violatingIssues.length > 0);

    return matchSearch && matchStatus && matchConflicts;
  });

  const conflictsCount = decisions.filter(d => d.violatingIssues && d.violatingIssues.length > 0).length;

  return (
    <div className="w-full space-y-6">
      {/* Header Info */}
      <div className="p-6 bg-sentinel-900 border border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-purple-400" />
            <h2 className="text-base font-bold text-slate-100">Decision Intelligence & ADR Knowledge Base</h2>
          </div>
          <p className="text-xs text-slate-400">
            Indexes Confluence architecture decisions, RFCs, and policies to detect conflicts with in-flight code changes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Filter Pills */}
          <div className="h-9 flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setActiveTab('ALL')}
              className={`h-7 px-3 rounded-lg font-semibold transition-colors ${
                activeTab === 'ALL'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All Decisions ({decisions.length})
            </button>
            <button
              onClick={() => setActiveTab('CONFLICTS')}
              className={`h-7 px-3 rounded-lg font-semibold transition-colors flex items-center gap-1.5 ${
                activeTab === 'CONFLICTS'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Active Conflicts ({conflictsCount})
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search ADRs..."
              className="h-9 pl-8 pr-3 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-purple-500 w-36 focus:w-48 transition-all"
            />
          </div>

          <div className="h-9 flex items-center bg-slate-950 border border-slate-800 rounded-lg px-2.5">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACCEPTED">Accepted / Active</option>
              <option value="PROPOSED">Proposed</option>
              <option value="DEPRECATED">Deprecated</option>
            </select>
          </div>
        </div>
      </div>

      {/* ADR Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredDecisions.map(decision => {
          const hasViolation = decision.violatingIssues && decision.violatingIssues.length > 0;

          return (
            <div
              key={decision.id}
              className={`p-6 rounded-2xl border flex flex-col justify-between space-y-4 transition-all ${
                hasViolation
                  ? 'bg-sentinel-900 border-rose-500/40 shadow-xl shadow-rose-950/20'
                  : 'bg-sentinel-900 border-slate-800'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                      {decision.key}
                    </span>
                    <ProvenanceBadge source={decision.source} />
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold uppercase ${
                    decision.status === 'ACCEPTED'
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400'
                  }`}>
                    {decision.status}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-100">{decision.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{decision.summary}</p>

                {/* Governed Components */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-mono text-slate-500">Governs:</span>
                  {decision.governedComponents.map((comp, idx) => (
                    <span key={idx} className="text-[11px] font-mono bg-slate-950 text-slate-300 px-2 py-0.5 rounded border border-slate-800">
                      {comp}
                    </span>
                  ))}
                </div>

                {/* Requirements */}
                <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg space-y-1.5 text-xs">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Architectural Requirements:</div>
                  {decision.requirements.map((req, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-[11px] text-slate-300">
                      <span className="text-purple-400 font-mono">•</span>
                      <span>{req}</span>
                    </div>
                  ))}
                </div>

                {/* Active Violation Alert */}
                {hasViolation && (
                  <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-lg space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                        <span>Policy Conflict Detected in Release 2.8.0</span>
                      </div>
                      <button
                        onClick={() => setSelectedConflictDecision(decision)}
                        className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 underline"
                      >
                        Inspect Drift
                      </button>
                    </div>
                    <p className="text-[11px] text-rose-200/80">
                      Jira changes in {decision.violatingIssues?.join(', ')} touch governed component without mandatory dual security signoff.
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="text-[11px] font-mono text-slate-500">
                  Updated: {new Date(decision.lastUpdated).toLocaleDateString()}
                </span>
                {decision.url && (
                  <a
                    href={decision.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-mono text-[11px]"
                  >
                    Open ADR in Confluence <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Side-by-Side ADR Drift Inspector Modal */}
      {selectedConflictDecision && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-2xl bg-sentinel-900 border border-slate-800 rounded-2xl p-6 shadow-2xl relative space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                  {selectedConflictDecision.key}
                </span>
                <h3 className="text-sm font-bold text-slate-100">
                  Architecture Drift & Policy Conflict Analysis
                </h3>
              </div>
              <button
                onClick={() => setSelectedConflictDecision(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Left: Mandate */}
              <div className="p-4 bg-slate-950 border border-purple-500/30 rounded-xl space-y-2">
                <div className="text-[11px] font-mono uppercase text-purple-400 font-semibold flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  Confluence Mandate (ADR-014)
                </div>
                <div className="text-slate-300 text-xs leading-relaxed">
                  "Any PR introducing or modifying authentication token handlers must implement OAuth 2.0 PKCE and obtain explicit InfoSec sign-off prior to merging."
                </div>
                <div className="pt-2 border-t border-slate-800 text-[10px] font-mono text-slate-500">
                  Status: ACCEPTED (Enforced since 2026-09-15)
                </div>
              </div>

              {/* Right: Drift */}
              <div className="p-4 bg-slate-950 border border-rose-500/30 rounded-xl space-y-2">
                <div className="text-[11px] font-mono uppercase text-rose-400 font-semibold flex items-center gap-1.5">
                  <GitPullRequest className="w-3.5 h-3.5" />
                  In-Flight Code Drift (PR #42)
                </div>
                <div className="text-slate-300 text-xs leading-relaxed">
                  "AUTH-104 token exchange handler continues using legacy Bearer authentication with static secret without PKCE flow. Merged without security review label."
                </div>
                <div className="pt-2 border-t border-slate-800 text-[10px] font-mono text-rose-400">
                  Violating Jira: AUTH-104 (In-Flight)
                </div>
              </div>
            </div>

            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-300">
              Remediation: Schedule InfoSec review meeting and request temporary architecture review approval in Action Center.
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-end gap-2">
              <button
                onClick={() => setSelectedConflictDecision(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
