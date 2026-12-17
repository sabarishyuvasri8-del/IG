import React from 'react';
import { RiskSeverity, RiskClassification } from '../types';
import { cn } from '../utils/cn';

const severityMeta: Record<RiskSeverity, { label: string; className: string; dot: string }> = {
  CRITICAL: {
    label: 'Critical',
    className: 'bg-[#ff3b30]/14 text-apple-redText border-[#ff3b30]/25',
    dot: 'bg-apple-red',
  },
  HIGH: {
    label: 'High',
    className: 'bg-[#ff9500]/14 text-apple-orangeText border-[#ff9500]/25',
    dot: 'bg-apple-orange',
  },
  MEDIUM: {
    label: 'Medium',
    className: 'bg-[#007aff]/12 text-apple-accentText border-[#007aff]/20',
    dot: 'bg-apple-accent',
  },
  LOW: {
    label: 'Low',
    className: 'bg-apple-fill2 text-apple-label2 border-transparent',
    dot: 'bg-apple-label3',
  },
};

const classificationMeta: Record<RiskClassification, { label: string; className: string }> = {
  CONFIRMED_BLOCKER: {
    label: 'Confirmed Blocker',
    className: 'border-[#ff3b30]/25 bg-[#ff3b30]/14 text-apple-redText',
  },
  POTENTIAL_RISK: {
    label: 'Potential Risk',
    className: 'border-[#ff9500]/25 bg-[#ff9500]/14 text-apple-orangeText',
  },
  AI_HYPOTHESIS: {
    label: 'AI Hypothesis',
    className: 'border-[#af52de]/25 bg-[#af52de]/14 text-[#8322b5] dark:text-[#da8fff]',
  },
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
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold',
          meta.className
        )}
      >
        <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} aria-hidden="true" />
        {meta.label}
      </span>
      {classificationMeta_ && (
        <span
          className={cn(
            'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold',
            classificationMeta_.className
          )}
        >
          {classificationMeta_.label}
        </span>
      )}
    </div>
  );
};
