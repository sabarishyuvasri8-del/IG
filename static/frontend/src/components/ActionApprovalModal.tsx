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
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="approve-action-title">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-fade-in" onClick={onClose} />

      <div className="relative flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-[22px] border border-apple-separator bg-apple-cell shadow-apple-sheet animate-sheet-in">
        <div className="flex items-start justify-between border-b border-apple-separator px-6 py-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#007aff]/12 text-apple-accentText">
              <ShieldCheck size={18} />
            </span>
            <div>
              <h3 id="approve-action-title" className="text-[17px] font-semibold text-apple-label">
                Approve Write Action
              </h3>
              <p className="text-[12.5px] text-apple-label2">Human-in-the-Loop authorization required</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-apple-fill2 text-apple-label2 transition-colors hover:bg-apple-fill hover:text-apple-label"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <div className="rounded-[14px] bg-apple-fill2 p-4">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#007aff]/12 px-2.5 py-0.5 text-[11px] font-semibold text-apple-accentText">
                {TYPE_LABELS[action.actionType] ?? action.actionType}
              </span>
              {targetKey && <EnvKey>{targetKey}</EnvKey>}
            </div>
            <p className="mt-2.5 text-[15px] font-semibold text-apple-label">{action.title}</p>
            <p className="mt-1 text-[13.5px] leading-relaxed text-apple-label2">
              {action.description || action.reason}
            </p>
          </div>

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-apple-label2">
              <FileText size={12} /> Supporting Evidence
            </p>
            <div className="rounded-[14px] border border-apple-separator bg-apple-bg2 p-4">
              <p className="text-[13.5px] leading-relaxed text-apple-label">{action.supportingEvidence}</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-[14px] bg-[#007aff]/10 px-4 py-3">
            <Bot size={16} className="mt-0.5 shrink-0 text-apple-accentText" />
            <p className="text-[12.5px] leading-relaxed text-apple-label">
              This proposal was synthesized by SENTINEL from your Jira and Confluence data. Review it before authorizing execution.
            </p>
          </div>

          <div>
            <label htmlFor="justification" className="mb-2 block text-[11.5px] font-semibold uppercase tracking-[0.05em] text-apple-label2">
              Justification (recorded in audit log)
            </label>
            <textarea
              id="justification"
              rows={2}
              value={justification}
              onChange={e => setJustification(e.target.value)}
              placeholder="Why is this action needed?"
              className="w-full resize-none rounded-[12px] border-0 bg-apple-fill2 px-3.5 py-2.5 text-[14px] text-apple-label placeholder:text-[var(--placeholder)] focus:outline-none focus:ring-2 focus:ring-apple-accent"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-[14px] bg-apple-fill2 px-4 py-3">
            <input
              type="checkbox"
              checked={confirmCheck}
              onChange={e => setConfirmCheck(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-apple-accent"
            />
            <span className="text-[13.5px] leading-snug text-apple-label">
              I understand this will{' '}
              <span className="font-semibold">write directly to the connected Jira project</span>{' '}
              on my behalf.
            </span>
          </label>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-apple-separator px-6 py-4">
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
