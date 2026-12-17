import React, { useEffect, useRef } from 'react';

interface ReadinessGaugeProps {
  score: number;
  verdict?: string;
  size?: number;
  label?: string;
}

/**
 * Semi-circular readiness gauge using Apple system status colors.
 */
export const ReadinessGauge: React.FC<ReadinessGaugeProps> = ({ score, verdict, size = 160, label }) => {
  const clamped = Math.max(0, Math.min(100, score));
  const pathRef = useRef<SVGPathElement>(null);

  const radius = 44;
  const endAngle = Math.PI * (1 + clamped / 100);
  const largeArc = clamped / 100 > 0.5 ? 1 : 0;
  const x = 50 + radius * Math.cos(endAngle);
  const y = 50 + radius * Math.sin(endAngle);

  const strokeColor =
    clamped >= 85 ? 'var(--green)' : clamped >= 65 ? 'var(--orange)' : 'var(--red)';
  const textColor =
    clamped >= 85 ? 'var(--green-text)' : clamped >= 65 ? 'var(--orange-text)' : 'var(--red-text)';

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;
    const length = Math.PI * radius;
    path.style.strokeDasharray = `${length}`;
    path.style.strokeDashoffset = `${length}`;
    requestAnimationFrame(() => {
      path.style.transition = 'stroke-dashoffset 0.6s cubic-bezier(0.32, 0.72, 0, 1)';
      path.style.strokeDashoffset = `${length * (1 - clamped / 100)}`;
    });
  }, [clamped]);

  return (
    <div className="relative inline-flex flex-col items-center" style={{ width: size }}>
      <svg viewBox="0 0 100 62" width={size} height={size * 0.62} aria-hidden="true">
        <path
          d="M 6 50 A 44 44 0 0 1 94 50"
          fill="none"
          stroke="var(--fill-2)"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          ref={pathRef}
          d={`M 6 50 A ${radius} ${radius} 0 ${largeArc} 1 ${x.toFixed(2)} ${y.toFixed(2)}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center" style={{ bottom: size * 0.06 }}>
        <span
          className="font-bold tabular-nums leading-none tracking-tight"
          style={{ color: textColor, fontSize: size * 0.22 }}
        >
          {clamped}
        </span>
        {label !== undefined ? (
          <span className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-apple-label2">
            {label}
          </span>
        ) : (
          verdict && (
            <span className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-apple-label2">
              of 100
            </span>
          )
        )}
      </div>
      {verdict && label === undefined && (
        <span
          className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: textColor }}
        >
          {verdict.replace(/_/g, ' ')}
        </span>
      )}
    </div>
  );
};
