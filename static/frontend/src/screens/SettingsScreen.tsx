import React from 'react';
import {
  Settings,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Radio,
  Cpu,
  Layers,
  Activity,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import { IntegrationHealth } from '../types';

interface SettingsScreenProps {
  health: IntegrationHealth | null;
  isSandboxMode: boolean;
  onToggleSandbox: (enabled: boolean) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  health,
  isSandboxMode,
  onToggleSandbox
}) => {
  if (!health) return <div className="p-8 text-center text-slate-400">Loading Integration Settings...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="p-6 bg-sentinel-900 border border-slate-800 rounded-2xl flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-bold text-slate-100">Integration Architecture & Diagnostics</h2>
          </div>
          <p className="text-xs text-slate-400">
            Real-time status of connected Atlassian APIs, Rovo Agent modules, Teamwork Graph, and runtime environment.
          </p>
        </div>

        {/* Sandbox Mode Toggle */}
        <div className="flex items-center gap-3 p-2 bg-slate-950 border border-slate-800 rounded-xl">
          <div className="text-right">
            <div className="text-xs font-semibold text-slate-200">Sandbox / Demo Mode</div>
            <div className="text-[10px] font-mono text-slate-400">Offline benchmark preview</div>
          </div>
          <button
            onClick={() => onToggleSandbox(!isSandboxMode)}
            className="text-cyan-400 hover:text-cyan-300 transition-colors"
          >
            {isSandboxMode ? (
              <ToggleRight className="w-8 h-8 text-cyan-400" />
            ) : (
              <ToggleLeft className="w-8 h-8 text-slate-600" />
            )}
          </button>
        </div>
      </div>

      {/* Grid of Integrations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Jira Cloud Card */}
        <div className="p-5 bg-sentinel-900 border border-slate-800 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-200">Jira Software Cloud</span>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              {health.jira.status}
            </span>
          </div>
          <div className="text-xs text-slate-400 font-mono">
            Endpoint: <span className="text-slate-200">{health.jira.siteUrl || 'Connected via @forge/api'}</span>
          </div>
          <div className="space-y-1.5 pt-2 border-t border-slate-800">
            <div className="text-[10px] font-mono uppercase text-slate-500">Granted Permission Scopes:</div>
            <div className="flex flex-wrap gap-1">
              {health.jira.scopesGranted.map((sc, i) => (
                <span key={i} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-cyan-300 border border-slate-800">
                  {sc}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Confluence Cloud Card */}
        <div className="p-5 bg-sentinel-900 border border-slate-800 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-200">Confluence Architecture Base</span>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              {health.confluence.status}
            </span>
          </div>
          <div className="text-xs text-slate-400 font-mono">
            Spaces Indexed: <span className="text-slate-200">{health.confluence.spacesCount || 4} Spaces</span>
          </div>
          <div className="text-xs text-slate-400 font-mono pt-2 border-t border-slate-800">
            ADR Detection: <span className="text-emerald-400 font-semibold">Active (cql: label in ("adr", "architecture"))</span>
          </div>
        </div>

        {/* Teamwork Graph Card */}
        <div className="p-5 bg-sentinel-900 border border-slate-800 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-200">Atlassian Teamwork Graph</span>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              {health.teamworkGraph.mode}
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            API queries `/graphql/twg`. When in preview/EAP status, seamlessly falls back to synthesized graph topology with explicit labeling.
          </p>
          <div className="text-[11px] font-mono text-cyan-300 pt-1">
            Status: {health.teamworkGraph.status}
          </div>
        </div>

        {/* Atlassian Rovo Agent Card */}
        <div className="p-5 bg-sentinel-900 border border-slate-800 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-200">Atlassian Rovo Agent</span>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/30">
              REGISTERED
            </span>
          </div>
          <div className="text-xs text-slate-400 font-mono">
            Agent Key: <span className="text-purple-300">{health.rovoAgent.agentKey}</span>
          </div>
          <div className="text-xs text-slate-400 font-mono">
            Exposed Forge Actions: <span className="text-slate-200">{health.rovoAgent.actionsCount} registered actions</span>
          </div>
        </div>
      </div>

      {/* Security Directives Box */}
      <div className="p-5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Security & Compliance Manifest</span>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          All data retrieval is permission-aware and authenticated via Atlassian 3LO (<code className="text-cyan-300">api.asUser()</code>).
          Zero secrets or LLM tokens are transmitted to the frontend. All write modifications strictly require explicit Human-in-the-Loop authorization.
        </p>
      </div>
    </div>
  );
};
