import React from 'react';
import { RiskSeverity, RiskClassification } from '../types';

export const SeverityBadge: React.FC<{ severity: RiskSeverity; classification?: RiskClassification }> = ({
  severity,
  classification
}) => {
  const getColors = () => {
    switch (severity) {
      case 'CRITICAL':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
      case 'HIGH':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'MEDIUM':
        return 'bg-sky-500/10 text-sky-400 border-sky-500/30';
      case 'LOW':
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/30';
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-medium border ${getColors()}`}>
        {severity}
      </span>
      {classification === 'CONFIRMED_BLOCKER' && (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-rose-600/20 text-rose-300 border border-rose-500/40 uppercase tracking-wider">
          BLOCKER
        </span>
      )}
    </div>
  );
};

