import React, { useState } from 'react';
import {
  Search,
  Filter,
  AlertOctagon,
  ExternalLink,
  ShieldAlert,
  ChevronRight,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';
import { RiskItem, RiskSeverity, RiskCategory } from '../types';
import { SeverityBadge } from '../components/SeverityBadge';
import { ProvenanceBadge } from '../components/ProvenanceBadge';

interface RiskExplorerProps {
  risks: RiskItem[];
  selectedRisk: RiskItem | null;
  onSelectRisk: (risk: RiskItem) => void;
  onMitigate: (risk: RiskItem) => void;
}

export const RiskExplorer: React.FC<RiskExplorerProps> = ({
  risks,
  selectedRisk,
  onSelectRisk,
  onMitigate
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const filteredRisks = risks.filter(r => {
    const matchesSearch =
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.relatedIssueKeys.some(k => k.toLowerCase().includes(searchQuery.toLowerCase())) ||
      r.affectedComponents.some(c => c.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesSeverity = severityFilter === 'ALL' || r.severity === severityFilter;
    const matchesCategory = categoryFilter === 'ALL' || r.category === categoryFilter;

    return matchesSearch && matchesSeverity && matchesCategory;
  });

  const activeRisk = selectedRisk || filteredRisks[0] || null;

  return (
    <div className="space-y-4">
      {/* Search and Filters Bar */}
      <div className="p-4 bg-sentinel-900 border border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by risk title, Jira issue key (e.g. AUTH-104), or component..."
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Severity Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400 font-mono text-[11px]">Severity:</span>
            <select
              value={severityFilter}
              onChange={e => setSeverityFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Severities</option>
              <option value="CRITICAL">Critical Only</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400 font-mono text-[11px]">Category:</span>
            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Categories</option>
              <option value="RELEASE">Release Risk</option>
              <option value="DEPENDENCY">Dependency Risk</option>
              <option value="ARCHITECTURE">Architecture Risk</option>
              <option value="OWNERSHIP">Ownership Risk</option>
              <option value="TESTING">Testing Risk</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main 2-Panel Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[600px]">
        {/* Left Column: Risk List (5 Cols) */}
        <div className="lg:col-span-5 space-y-3 max-h-[750px] overflow-y-auto pr-1">
          {filteredRisks.length === 0 ? (
            <div className="p-8 text-center text-slate-500 bg-sentinel-900 border border-slate-800 rounded-xl text-xs">
              No matching risks found for criteria.
            </div>
          ) : (
            filteredRisks.map(risk => {
              const isSelected = activeRisk?.id === risk.id;
              return (
                <div
                  key={risk.id}
                  onClick={() => onSelectRisk(risk)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all space-y-2 ${
                    isSelected
                      ? 'bg-slate-900 border-cyan-500 shadow-lg shadow-cyan-950/40 ring-1 ring-cyan-500/50'
                      : 'bg-sentinel-900/90 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <SeverityBadge severity={risk.severity} classification={risk.classification} />
                    <span className="text-[11px] font-mono text-slate-500">
                      Conf: {(risk.confidence * 100).toFixed(0)}%
                    </span>
                  </div>

                  <h3 className={`text-xs font-semibold leading-snug ${isSelected ? 'text-cyan-200' : 'text-slate-200'}`}>
                    {risk.title}
                  </h3>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono pt-1 border-t border-slate-800/60">
                    <span>{risk.category}</span>
                    <span className="text-cyan-400">{risk.relatedIssueKeys.join(', ') || 'No linked issues'}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Deep Evidence & Mitigation Drawer (7 Cols) */}
        <div className="lg:col-span-7 bg-sentinel-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          {activeRisk ? (
            <div className="space-y-6">
              {/* Header */}
              <div className="space-y-2 pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={activeRisk.severity} classification={activeRisk.classification} />
                  <span className="text-xs font-mono text-slate-400">Category: {activeRisk.category}</span>
                  <span className="text-xs font-mono text-slate-400">• Confidence: {(activeRisk.confidence * 100).toFixed(0)}%</span>
                </div>
                <h2 className="text-lg font-bold text-slate-100 leading-snug">
                  {activeRisk.title}
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {activeRisk.description}
                </p>
              </div>

              {/* Supporting Evidence Container */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
                    Verified Evidentiary Trail ({activeRisk.evidence.length} Artifacts)
                  </h3>
                  <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Grounded In Source
                  </span>
                </div>

                <div className="space-y-2.5">
                  {activeRisk.evidence.map((ev, i) => (
                    <div
                      key={i}
                      className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <ProvenanceBadge source={ev.source} />
                          <span className="font-semibold text-slate-200">{ev.title}</span>
                        </div>
                        {ev.url && (
                          <a
                            href={ev.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-mono text-[11px]"
                          >
                            Open in Atlassian <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <p className="text-slate-300 font-mono text-[11px] bg-slate-900/60 p-2 rounded border border-slate-800/80">
                        {ev.snippet}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Impacted Components & Ownership */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-950/70 border border-slate-800 rounded-lg text-xs">
                <div>
                  <span className="text-slate-500 font-mono text-[11px]">Affected Components:</span>
                  <div className="mt-1 font-medium text-slate-200">
                    {activeRisk.affectedComponents.join(', ') || 'Global release scope'}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 font-mono text-[11px]">Responsible Parties:</span>
                  <div className="mt-1 font-medium text-slate-200">
                    {activeRisk.responsibleParties.join(', ') || 'Unassigned'}
                  </div>
                </div>
              </div>

              {/* Recommended Mitigation */}
              <div className="p-4 bg-cyan-950/20 border border-cyan-500/30 rounded-xl space-y-2">
                <div className="text-xs font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                  Recommended Engineering Mitigation
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {activeRisk.recommendedMitigation}
                </p>
              </div>

              {/* Action trigger button */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-end">
                <button
                  onClick={() => onMitigate(activeRisk)}
                  className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-slate-950 rounded-lg text-xs font-bold shadow-lg shadow-cyan-500/20 transition-all"
                >
                  Stage Action in Action Center
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-500 text-xs">
              Select a risk to inspect its verified evidence.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
