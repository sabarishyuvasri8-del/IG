import React from 'react';
import { ReleaseVerdict } from '../types';

interface ReadinessGaugeProps {
  score: number;
  verdict: ReleaseVerdict;
  size?: number;
}

export const ReadinessGauge: React.FC<ReadinessGaugeProps> = ({ score, verdict, size = 160 }) => {
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const getColor = () => {
    if (score >= 85) return '#10B981'; // Emerald
    if (score >= 65) return '#F59E0B'; // Amber
    return '#F43F5E'; // Rose
  };

  const getVerdictLabel = () => {
    switch (verdict) {
      case 'READY_FOR_REVIEW':
        return 'Ready for Review';
      case 'READY_WITH_IDENTIFIED_RISKS':
        return 'Ready with Risks';
      case 'NOT_READY':
        return 'Not Ready';
      case 'INSUFFICIENT_INFORMATION':
      default:
        return 'Insufficient Info';
    }
  };

  const getVerdictBadgeStyle = () => {
    switch (verdict) {
      case 'READY_FOR_REVIEW':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'READY_WITH_IDENTIFIED_RISKS':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'NOT_READY':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
      case 'INSUFFICIENT_INFORMATION':
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/30';
    }
  };

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="w-full h-full transform -rotate-90">
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#1E293B"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {/* Dynamic meter fill */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={getColor()}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-4xl font-extrabold tracking-tight font-mono text-slate-100">
            {score}
          </span>
          <span className="text-[11px] uppercase tracking-wider text-slate-400 font-mono">
            / 100
          </span>
        </div>
      </div>

      <div className="mt-3">
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getVerdictBadgeStyle()}`}>
          {getVerdictLabel()}
        </span>
      </div>
    </div>
  );
};

