import React, { useState } from 'react';
import { RecommendedAction } from '../types';
import { CheckCircle2, XCircle, AlertTriangle, ArrowRight, Loader2 } from 'lucide-react';

interface ActionApprovalModalProps {
  action: RecommendedAction | null;
  onClose: () => void;
  onConfirm: (action: RecommendedAction) => Promise<void>;
}

export const ActionApprovalModal: React.FC<ActionApprovalModalProps> = ({
  action,
  onClose,
  onConfirm
}) => {
  const [isExecuting, setIsExecuting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!action) return null;

  const handleExecute = async () => {
    try {
      setIsExecuting(true);
      setError(null);
      await onConfirm(action);
      setIsExecuting(false);
      onClose();
    } catch (err: any) {
      setIsExecuting(false);
      setError(err.message || 'Action execution failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-xl bg-sentinel-900 border border-slate-700/80 rounded-xl shadow-2xl p-6 overflow-hidden">
        {/* Glow accent */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500" />

        <div className="flex items-start justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-100">
                Human-in-the-Loop Approval Required
              </h3>
              <p className="text-xs text-slate-400">
                Consequential write action requires explicit authorized confirmation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isExecuting}
            className="text-slate-400 hover:text-slate-200 transition-colors p-1"
          >
            ✕
          </button>
        </div>

        <div className="py-4 space-y-4 text-sm">
          <div>
            <label className="text-xs font-mono text-slate-400 uppercase tracking-wider">Proposed Action</label>
            <div className="mt-1 font-semibold text-slate-200">{action.title}</div>
            <p className="mt-1 text-xs text-slate-300">{action.description}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 p-3 bg-sentinel-950/70 border border-slate-800/80 rounded-lg text-xs">
            <div>
              <span className="text-slate-500 font-mono">Action Type:</span>
              <div className="mt-0.5 font-mono text-cyan-300">{action.actionType}</div>
            </div>
            <div>
              <span className="text-slate-500 font-mono">Target Entity:</span>
              <div className="mt-0.5 font-mono text-slate-200">{action.targetEntityType}: {action.targetEntityKey}</div>
            </div>
          </div>

          <div>
            <label className="text-xs font-mono text-slate-400 uppercase tracking-wider">Reason & Evidentiary Grounding</label>
            <div className="mt-1 p-2.5 bg-sentinel-950/50 border border-slate-800/60 rounded text-xs text-slate-300">
              <span className="text-amber-400 font-medium">Why: </span>
              {action.reason}
              <div className="mt-1.5 pt-1.5 border-t border-slate-800/80 text-[11px] text-slate-400">
                <span className="text-cyan-400 font-mono">Evidence: </span>
                {action.supportingEvidence}
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-mono text-slate-400 uppercase tracking-wider">Payload Preview (To be dispatched to Jira REST)</label>
            <pre className="mt-1 p-2.5 bg-slate-950 rounded border border-slate-800 text-[11px] font-mono text-emerald-400 overflow-x-auto max-h-32">
              {JSON.stringify(action.payload, null, 2)}
            </pre>
          </div>

          {error && (
            <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded text-xs text-rose-300">
              {error}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isExecuting}
            className="h-9 px-4 flex items-center justify-center text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExecute}
            disabled={isExecuting}
            className="h-9 flex items-center gap-2 px-4 text-xs font-semibold text-slate-950 bg-gradient-to-r from-cyan-400 to-cyan-300 hover:from-cyan-300 hover:to-cyan-200 rounded-lg shadow-lg shadow-cyan-500/20 transition-all transform hover:scale-[1.01]"
          >
            {isExecuting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Executing in Jira...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                Approve & Execute Action
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

