import React, { useState } from 'react';
import {
  CheckSquare,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  ExternalLink,
  History,
  ShieldCheck,
  Plus,
  Download,
  Search,
  Check,
  Filter,
  Layers,
  Sparkles
} from 'lucide-react';
import { RecommendedAction } from '../types';

interface ActionCenterProps {
  actions: RecommendedAction[];
  auditLogs: any[];
  onOpenApproval: (action: RecommendedAction) => void;
  onBatchApproveAll?: () => void;
  onShowToast?: (title: string, message?: string, type?: 'success' | 'info' | 'warn' | 'error') => void;
}

export const ActionCenter: React.FC<ActionCenterProps> = ({
  actions,
  auditLogs,
  onOpenApproval,
  onBatchApproveAll,
  onShowToast
}) => {
  const [activeTab, setActiveTab] = useState<'STAGED' | 'AUDIT'>('STAGED');
  const [auditSearch, setAuditSearch] = useState('');
  const [actionStatusFilter, setActionStatusFilter] = useState<string>('ALL');

  const filteredActions = actions.filter(a => {
    if (actionStatusFilter === 'ALL') return true;
    return a.status === actionStatusFilter;
  });

  const filteredAuditLogs = auditLogs.filter(log => {
    if (!auditSearch) return true;
    const query = auditSearch.toLowerCase();
    return (
      log.actionType?.toLowerCase().includes(query) ||
      log.targetKey?.toLowerCase().includes(query) ||
      log.executedBy?.toLowerCase().includes(query) ||
      log.details?.toLowerCase().includes(query)
    );
  });

  const handleExportAuditLogs = () => {
    const dataStr = JSON.stringify(auditLogs, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sentinel-audit-log-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    if (onShowToast) {
      onShowToast('Audit Log Exported', `Downloaded ${auditLogs.length} audit trail records as JSON`, 'success');
    }
  };

  const pendingCount = actions.filter(a => a.status === 'PROPOSED').length;

  return (
    <div className="w-full space-y-6">
      {/* Header Info Banner */}
      <div className="p-6 bg-sentinel-900 border border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-bold text-slate-100">Action Center & Governance Workflow</h2>
          </div>
          <p className="text-xs text-slate-400">
            Human-in-the-Loop execution. Turn risk intelligence into approved Jira tickets, assignments, and reviews.
          </p>
        </div>

        <div className="h-9 flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('STAGED')}
            className={`h-7 px-3 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'STAGED'
                ? 'bg-cyan-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Staged Mitigations ({actions.length})
          </button>
          <button
            onClick={() => setActiveTab('AUDIT')}
            className={`h-7 px-3 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'AUDIT'
                ? 'bg-cyan-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Audit History ({auditLogs.length})
          </button>
        </div>
      </div>

      {activeTab === 'STAGED' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h3 className="text-xs font-mono uppercase text-slate-400 tracking-wider">
                Pending Authorization ({pendingCount} Actions)
              </h3>
              <div className="h-8 flex items-center gap-1 text-[11px] font-mono bg-slate-950 border border-slate-800 rounded-lg p-1">
                <button
                  onClick={() => setActionStatusFilter('ALL')}
                  className={`h-6 px-2 rounded transition-colors ${actionStatusFilter === 'ALL' ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  All
                </button>
                <button
                  onClick={() => setActionStatusFilter('PROPOSED')}
                  className={`h-6 px-2 rounded transition-colors ${actionStatusFilter === 'PROPOSED' ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  Pending ({pendingCount})
                </button>
                <button
                  onClick={() => setActionStatusFilter('EXECUTED')}
                  className={`h-6 px-2 rounded transition-colors ${actionStatusFilter === 'EXECUTED' ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  Executed
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[11px] font-mono text-cyan-400">
                Zero Autonomous Write Operations
              </span>
            </div>
          </div>

          {filteredActions.length === 0 ? (
            <div className="p-12 text-center text-slate-500 bg-sentinel-900 border border-slate-800 rounded-2xl text-xs space-y-2">
              <CheckCircle2 className="w-8 h-8 mx-auto text-slate-600" />
              <div>No staged actions in this category. All pending workflows have been authorized.</div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredActions.map(action => (
                <div
                  key={action.id}
                  className={`p-5 bg-sentinel-900 border rounded-2xl flex flex-col justify-between space-y-4 shadow-lg transition-all ${
                    action.status === 'EXECUTED'
                      ? 'border-emerald-500/40 bg-emerald-950/10'
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/60 uppercase font-semibold">
                        {action.actionType}
                      </span>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${
                        action.status === 'EXECUTED'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      }`}>
                        {action.status}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-100">{action.title}</h4>
                    <p className="text-xs text-slate-300 leading-relaxed">{action.description}</p>

                    <div className="p-2.5 bg-slate-950 rounded-lg text-xs space-y-1">
                      <div className="text-[11px] text-slate-400">
                        <span className="text-slate-500 font-mono">Target: </span>
                        <span className="text-slate-200 font-mono">{action.targetEntityType} ({action.targetEntityKey})</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        <span className="text-slate-500 font-mono">Supporting Evidence: </span>
                        <span className="text-cyan-300/90">{action.supportingEvidence}</span>
                      </div>
                      {action.resultRef && (
                        <div className="text-[11px] text-emerald-400 font-mono font-bold pt-1">
                          Created Jira Ticket: {action.resultRef}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] font-mono text-slate-500">
                      {action.status === 'EXECUTED' ? 'Logged to Audit Trail' : 'Requires User Review'}
                    </span>
                    {action.status === 'EXECUTED' ? (
                      <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        Dispatched
                      </span>
                    ) : (
                      <button
                        onClick={() => onOpenApproval(action)}
                        className="h-9 flex items-center gap-1.5 px-3.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg text-xs font-bold transition-all shadow-md shadow-cyan-500/20 transform hover:scale-[1.01]"
                      >
                        Review & Authorize
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Audit Log Table */
        <div className="p-6 bg-sentinel-900 border border-slate-800 rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between pb-3 border-b border-slate-800 gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">Forge Storage Write Audit Trail</h3>
              <p className="text-xs text-slate-400">Immutable record of all user-approved actions dispatched to Atlassian APIs</p>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={auditSearch}
                  onChange={e => setAuditSearch(e.target.value)}
                  placeholder="Filter audit log..."
                  className="h-9 pl-8 pr-3 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 w-44"
                />
              </div>

              <button
                onClick={handleExportAuditLogs}
                className="h-9 flex items-center gap-1.5 px-3 bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg text-xs font-semibold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export
              </button>

              <div className="h-9 flex items-center gap-1.5 px-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
                storage:app verified
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 font-mono uppercase text-[10px]">
                <tr>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Action Type</th>
                  <th className="p-3">Target Key</th>
                  <th className="p-3">Executed By</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Details / Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 font-mono text-slate-300">
                {filteredAuditLogs.map((log, i) => (
                  <tr key={i} className="hover:bg-slate-950/40">
                    <td className="p-3 text-[11px] text-slate-500">{new Date(log.executedAt).toLocaleString()}</td>
                    <td className="p-3 text-cyan-300 font-semibold">{log.actionType}</td>
                    <td className="p-3 text-slate-200">{log.targetKey}</td>
                    <td className="p-3 text-slate-400">{log.executedBy}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.status === 'SUCCESS' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-300 text-xs">{log.details || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
