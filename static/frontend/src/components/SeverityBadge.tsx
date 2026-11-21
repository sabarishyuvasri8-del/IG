import React from 'react';
import { RiskSeverity, RiskClassification } from '../types';
import { cn } from '../utils/cn';

const severityMeta: Record<RiskSeverity, { label: string; className: string; dot: string }> = {
  CRITICAL: { label: 'Critical', className: 'bg-rose-500/10 text-rose-400 border-rose-500/25', dot: 'bg-rose-400' },
  HIGH:     { label: 'High',     className: 'bg-amber-500/10 text-amber-400 border-amber-500/25', dot: 'bg-amber-400' },
  MEDIUM:   { label: 'Medium',   className: 'bg-sky-500/10 text-sky-400 border-sky-500/25', dot: 'bg-sky-400' },
  LOW:      { label: 'Low',      className: 'bg-slate-700/30 text-slate-400 border-slate-600/40', dot: 'bg-slate-400' },
};

const classificationMeta: Record<RiskClassification, { label: string; className: string }> = {
  CONFIRMED_BLOCKER: { label: 'Confirmed Blocker', className: 'border-rose-500/30 bg-rose-500/10 text-rose-300' },
  POTENTIAL_RISK:    { label: 'Potential Risk',    className: 'border-amber-500/30 bg-amber-500/10 text-amber-300' },
  AI_HYPOTHESIS:     { label: 'AI Hypothesis',     className: 'border-violet-500/30 bg-violet-500/10 text-violet-300' },
};

export const SeverityBadge: React.FC<{
  severity: RiskSeverity;
  classification?: RiskClassification;
  className?: string;
}> = ({ severity, classification, className }) => {
  const meta = severityMeta[severity] ?? severityMeta.LOW;
  const classificationMeta_ = classification ? classificationMeta[classification] : null;
  return (
    <div className={cn('inline-flex flex-wrap items-center gap-1.5', className)}>
      <span className={cn('inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold', meta.className)}>
        <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} />
        {meta.label}
      </span>
      {classificationMeta_ && (
        <span className={cn('inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold', classificationMeta_.className)}>
          {classificationMeta_.label}
        </span>
      )}
    </div>
  );
};
