import React, { useState } from 'react';
import {
  Send,
  Bot,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Loader2
} from 'lucide-react';
import { AIInvestigationResponse, RecommendedAction } from '../types';
import { ProvenanceBadge } from '../components/ProvenanceBadge';

interface AIInvestigatorProps {
  onAskAI: (query: string) => Promise<AIInvestigationResponse>;
  onExecuteAction: (action: RecommendedAction) => void;
}

export const AIInvestigator: React.FC<AIInvestigatorProps> = ({
  onAskAI,
  onExecuteAction
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<AIInvestigationResponse[]>([]);

  const handleAsk = async (promptText: string) => {
    if (!promptText.trim()) return;
    try {
      setLoading(true);
      const res = await onAskAI(promptText);
      setHistory(prev => [res, ...prev]);
      setQuery('');
      setLoading(false);
    } catch (err) {
      setLoading(false);
    }
  };

  const sampleQuestions = [
    'Can we safely release version 2.8.0 right now?',
    'Which unresolved issues could block the payment service?',
    'Show me the dependencies affecting authentication.',
    'Are there architectural decisions that conflict with current development?',
    'Who owns the components affected by this release?'
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Rovo Agent Header Card */}
      <div className="p-6 bg-gradient-to-r from-slate-900 via-sentinel-900 to-cyan-950/40 border border-cyan-500/30 rounded-2xl flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Bot className="w-6 h-6 text-slate-950 font-bold" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-100">Sentinel AI Investigator</h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-semibold uppercase">
                Rovo Native Agent
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Strictly grounded reasoning engine. Every output separates facts, conclusions, assumptions, and workflows.
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2 text-xs font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
          <ShieldCheck className="w-4 h-4" />
          Anti-Prompt Injection Active
        </div>
      </div>

      {/* Suggested Questions */}
      <div className="space-y-2">
        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Curated Engineering Inquiries:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {sampleQuestions.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleAsk(q)}
              disabled={loading}
              className="text-xs text-left px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-cyan-200 border border-slate-800 hover:border-cyan-500/30 rounded-lg transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <form
        onSubmit={e => {
          e.preventDefault();
          handleAsk(query);
        }}
        className="relative"
      >
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Ask Sentinel any question about releases, dependencies, ADRs, or blockers..."
          className="w-full pl-4 pr-24 py-3.5 bg-sentinel-900 border border-slate-700/80 rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 shadow-xl"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 disabled:opacity-50 text-slate-950 font-semibold text-xs rounded-lg flex items-center gap-1.5 transition-all"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>Investigate</span>
              <Send className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </form>

      {/* Structured Responses Stream */}
      <div className="space-y-6 pt-2">
        {history.length === 0 && !loading && (
          <div className="p-12 text-center text-slate-500 border border-dashed border-slate-800 rounded-2xl space-y-2">
            <Bot className="w-8 h-8 mx-auto text-slate-600" />
            <div className="text-xs">No active investigation running. Select a question above or type your inquiry.</div>
          </div>
        )}

        {history.map((resp, i) => (
          <div
            key={i}
            className="p-6 bg-sentinel-900 border border-slate-800 rounded-2xl shadow-xl space-y-5 animate-fadeIn"
          >
            {/* Question Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="text-xs font-mono text-cyan-400 font-medium">
                Q: <span className="text-slate-100 font-sans text-sm font-semibold ml-1">{resp.query}</span>
              </div>
              <span className="text-[10px] font-mono text-slate-500">
                {new Date(resp.generatedAt).toLocaleTimeString()}
              </span>
            </div>

            {/* 4-Tier Structured Output Grid */}
            <div className="space-y-4">
              {/* Tier 1: Retrieved Facts */}
              <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>1. Retrieved Facts (Grounded Telemetry)</span>
                </div>
                <div className="space-y-2">
                  {resp.retrievedFacts.map((fact, idx) => (
                    <div key={idx} className="flex items-start justify-between gap-3 text-xs">
                      <div className="flex items-start gap-2">
                        <span className="text-slate-500 font-mono">•</span>
                        <span className="text-slate-200">{fact.fact}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <ProvenanceBadge source={fact.source} />
                        {fact.refUrl && (
                          <a
                            href={fact.refUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-cyan-400 hover:text-cyan-300 p-0.5"
                            title="Inspect Object"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tier 2: Reasoned Conclusions */}
              <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>2. Reasoned Conclusions (Risk Correlations)</span>
                </div>
                <div className="space-y-1.5">
                  {resp.reasonedConclusions.map((conc, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                      <span className="text-cyan-400 font-mono">→</span>
                      <span>{conc}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tier 3: Unverified Assumptions */}
              <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-amber-400 font-semibold">
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>3. Unverified Assumptions & Unknowns</span>
                </div>
                <div className="space-y-1.5">
                  {resp.unverifiedAssumptions.map((assump, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-400">
                      <span className="text-amber-500 font-mono">?</span>
                      <span>{assump}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tier 4: Recommended Actions */}
              {resp.recommendedActions.length > 0 && (
                <div className="p-4 bg-cyan-950/20 border border-cyan-500/30 rounded-xl space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-cyan-300 font-semibold">
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>4. Recommended Engineering Actions</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {resp.recommendedActions.map((act) => (
                      <div
                        key={act.id}
                        className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex flex-col justify-between space-y-2"
                      >
                        <div>
                          <div className="text-xs font-semibold text-slate-200">{act.title}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{act.description}</div>
                        </div>
                        <button
                          onClick={() => onExecuteAction(act)}
                          className="self-end px-3 py-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded text-[11px] font-bold transition-colors"
                        >
                          Send to Action Center
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
