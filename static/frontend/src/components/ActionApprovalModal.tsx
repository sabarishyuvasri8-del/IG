import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  Bot,
  FileText,
  ArrowRight,
} from 'lucide-react';
import { RecommendedAction } from '../types';
import { Button, EnvKey } from './ui';
import { cn } from '../utils/cn';

const TYPE_LABELS: Record<RecommendedAction['actionType'], string> = {
  CREATE_JIRA_ISSUE: 'Create Jira Issue',
  ADD_COMMENT: 'Add Jira Comment',
  ASSIGN_ISSUE: 'Assign Component Lead',
  LINK_ISSUES: 'Link Issues',
  REQUEST_REVIEW: 'Request Architecture Review',
};

export const ActionApprovalModal: React.FC<{
  action: RecommendedAction | null;
  onClose: () => void;
  onConfirm: (action: RecommendedAction) => void | Promise<void>;
}> = ({ action, onClose, onConfirm }) => {
  const [justification, setJustification] = useState('');
  const [confirmCheck, setConfirmCheck] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (action) {
      setJustification('');
      setConfirmCheck(false);
      setSubmitting(false);
    }
  }, [action]);

  // Escape to dismiss
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (action) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [action, onClose]);

  if (!action) return null;

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await onConfirm(action);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const targetKey = action.payload?.issueKey || action.targetEntityKey;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-sentinel-950/80 backdrop-blur-sm animate-fade-in" onClick={onClose} />

      {/* Dialog */}
      <div className="relative mx-4 flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-600/50 bg-sentinel-850 shadow-lift animate-scale-in">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-700/40 px-6 py-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400 shadow-glow-accent">
              <ShieldCheck size={18} />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-50">Approve Write Action</h3>
              <p className="text-xs text-slate-500">Human-in-the-Loop authorization required</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-700/40 hover:text-slate-200" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Action summary */}
          <div className="rounded-xl border border-slate-700/50 bg-sentinel-900/70 p-4">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-cyan-500/10 px-2 py-0.5 text-[11px] font-bold text-cyan-300 uppercase tracking-wider border border-cyan-500/20">
                {TYPE_LABELS[action.actionType] ?? action.actionType}
              </span>
              {targetKey && <EnvKey>{targetKey}</EnvKey>}
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-100">{action.title}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-slate-400">
              {action.description || action.reason}
            </p>
          </div>

          {/* Evidence trace */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
              <FileText size={12} /> Supporting Evidence
            </p>
            <div className="rounded-xl border border-slate-700/40 bg-sentinel-900/50 px-4 py-3">
              <p className="text-[13px] leading-relaxed text-slate-300">{action.supportingEvidence}</p>
            </div>
          </div>

          {/* AI provenance callout */}
          <div className="flex items-start gap-2.5 rounded-xl border border-violet-500/25 bg-violet-500/10 px-4 py-3">
            <Bot size={16} className="mt-0.5 shrink-0 text-violet-400" />
            <p className="text-xs leading-relaxed text-violet-300">
              This proposal was synthesized by SENTINEL from your Jira and Confluence data. Review it
              the way you would review a colleague's suggestion — content is not executed until you
              authorize it here.
            </p>
          </div>

          {/* Justification */}
          <div>
            <label htmlFor="justification" className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
              Justification (recorded in audit log)
            </label>
            <textarea
              id="justification"
              rows={2}
              value={justification}
              onChange={e => setJustification(e.target.value)}
              placeholder="Why is this action needed?"
              className="w-full resize-none rounded-lg border border-slate-700/50 bg-sentinel-900/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-500/50 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            />
          </div>

          {/* Explicit acknowledgement */}
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-700/50 bg-sentinel-900/50 px-4 py-3">
            <input
              type="checkbox"
              checked={confirmCheck}
              onChange={e => setConfirmCheck(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-cyan-500"
            />
            <span className="text-[13px] leading-snug text-slate-300">
              I understand this will{' '}
              <span className="font-semibold text-slate-100">
                write directly to the connected Jira project
              </span>{' '}
              on my behalf.
            </span>
          </label>
        </div>

        {/* Footer */}
        <div
          className={cn(
            'flex items-center justify-between gap-3 border-t border-slate-700/40 px-6 py-4',
            !confirmCheck && 'opacity-60'
          )}
        >
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleConfirm}
            disabled={!confirmCheck || submitting}
          >
            {submitting ? 'Dispatching…' : 'Authorize & Dispatch'}
            {!submitting && <ArrowRight size={15} />}
          </Button>
        </div>
      </div>
    </div>
  );
};
