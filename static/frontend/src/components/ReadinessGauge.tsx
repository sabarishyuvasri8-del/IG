import React, { useEffect, useRef } from 'react';
import { cn } from '../utils/cn';

interface ReadinessGaugeProps {
  score: number;
  verdict?: string;
  size?: number;
  label?: string;
}

/**
 * Semi-circular readiness gauge with animated arc sweep and a neutral,
 * data-first visual treatment. Colors are derived strictly from score bands
 * (>=85 emerald, >=65 amber, otherwise rose) so the visual always matches
 * the documented verdict thresholds.
 */
export const ReadinessGauge: React.FC<ReadinessGaugeProps> = ({ score, verdict, size = 160, label }) => {
  const clamped = Math.max(0, Math.min(100, score));
  const pathRef = useRef<SVGPathElement>(null);

  // Arc geometry: 180° sweep from left to right
  const radius = 44;
  const startAngle = Math.PI;
  const endAngle = Math.PI * (1 + clamped / 100);
  const largeArc = clamped / 100 > 0.5 ? 1 : 0;
  const x = 50 + radius * Math.cos(endAngle);
  const y = 50 + radius * Math.sin(endAngle);

  const color =
    clamped >= 85 ? '#10B981' : clamped >= 65 ? '#F59E0B' : '#F43F5E';

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;
    const length = Math.PI * radius;
    path.style.strokeDasharray = `${length}`;
    path.style.strokeDashoffset = `${length}`;
    // Trigger the transition on next frame
    requestAnimationFrame(() => {
      path.style.transition = 'stroke-dashoffset 0.8s ease';
      path.style.strokeDashoffset = `${length * (1 - clamped / 100)}`;
    });
  }, [clamped]);

  return (
    <div className="relative inline-flex flex-col items-center" style={{ width: size }}>
      <svg viewBox="0 0 100 62" width={size} height={size * 0.62}>
        {/* Track */}
        <path
          d="M 6 50 A 44 44 0 0 1 94 50"
          fill="none"
          stroke="#334155"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {/* Value */}
        <path
          ref={pathRef}
          d={`M 6 50 A ${radius} ${radius} 0 ${largeArc} 1 ${x.toFixed(2)} ${y.toFixed(2)}`}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center" style={{ bottom: size * 0.06 }}>
        <span
          className="font-bold tabular-nums leading-none tracking-tight"
          style={{ color, fontSize: size * 0.22 }}
        >
          {clamped}
        </span>
        {label !== undefined ? (
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            {label}
          </span>
        ) : (
          verdict && <span className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400">of 100</span>
        )}
      </div>
      {verdict && label === undefined && (
        <span
          className="mt-0.5 text-[10px] font-medium uppercase tracking-wider"
          style={{ color }}
        >
          {verdict.replace(/_/g, ' ')}
        </span>
      )}
    </div>
  );
};
