import React from 'react';
import { RiskSeverity, RiskClassification, ReleaseVerdict, DataSource } from '../types';
import { SeverityBadge } from './SeverityBadge';

/* ------------------------------------------------------------------ */
/* Utility                                                             */
/* ------------------------------------------------------------------ */
export const cn = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(' ');

/* ------------------------------------------------------------------ */
/* Card — the universal surface for every panel                        */
/* ------------------------------------------------------------------ */
export const Card: React.FC<{
  title?: string;
  subtitle?: string;
  headerActions?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, headerActions, className, bodyClassName, children }) => (
  <section
    className={cn(
      'rounded-xl border border-white/[0.07] bg-sentinel-850 shadow-panel',
      className
    )}
  >
    {(title || subtitle || headerActions) && (
      <header className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-4 py-3">
        <div className="min-w-0">
          {title && (
            <h2 className="text-[13px] font-semibold leading-5 tracking-[-0.01em] text-slate-200">
              {title}
            </h2>
          )}
          {subtitle && <p className="mt-0.5 text-[11.5px] leading-4 text-slate-500">{subtitle}</p>}
        </div>
        {headerActions && <div className="flex shrink-0 items-center gap-2">{headerActions}</div>}
      </header>
    )}
    <div className={cn('p-4', bodyClassName)}>{children}</div>
  </section>
);

/* ------------------------------------------------------------------ */
/* PageHeader — top-of-screen metadata bar                             */
/* ------------------------------------------------------------------ */
export const PageHeader: React.FC<{
  title: string;
  description?: string;
  actions?: React.ReactNode;
  eyebrow?: string;
}> = ({ title, description, actions, eyebrow }) => (
  <div className="flex flex-wrap items-start justify-between gap-4">
    <div className="min-w-0">
      {eyebrow && (
        <p className="mb-1 text-[10.5px] font-medium uppercase tracking-[0.14em] text-slate-500">
          {eyebrow}
        </p>
      )}
      <h1 className="text-[20px] font-semibold leading-7 tracking-[-0.015em] text-slate-50">
        {title}
      </h1>
      {description && (
        <p className="mt-1 max-w-2xl text-[13px] leading-5 text-slate-400">{description}</p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

/* ------------------------------------------------------------------ */
/* StatTile — dashboard KPI cell                                       */
/* ------------------------------------------------------------------ */
type TileTone = 'default' | 'critical' | 'warning' | 'success' | 'accent';

const tileToneStyles: Record<TileTone, { icon: string; value: string; dot: string }> = {
  default:  { icon: 'text-slate-400',   value: 'text-slate-50',    dot: 'bg-slate-500' },
  critical: { icon: 'text-rose-400',    value: 'text-rose-300',    dot: 'bg-rose-400' },
  warning:  { icon: 'text-amber-400',   value: 'text-amber-300',   dot: 'bg-amber-400' },
  success:  { icon: 'text-emerald-400', value: 'text-emerald-300', dot: 'bg-emerald-400' },
  accent:   { icon: 'text-cyan-400',    value: 'text-cyan-300',    dot: 'bg-cyan-400' },
};

export const StatTile: React.FC<{
  label: string;
  value: React.ReactNode;
  sub?: string;
  tone?: TileTone;
  icon?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}> = ({ label, value, sub, tone = 'default', icon, footer, className }) => {
  const t = tileToneStyles[tone];
  return (
    <div
      className={cn(
        'rounded-xl border border-white/[0.07] bg-sentinel-850 p-4 shadow-panel',
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[10.5px] font-medium uppercase tracking-[0.08em] text-slate-500">
          <span className={cn('h-1.5 w-1.5 rounded-full', t.dot)} />
          {label}
        </p>
        {icon && <span className={cn('shrink-0', t.icon)}>{icon}</span>}
      </div>
      <p className={cn('mt-2.5 text-[26px] font-semibold leading-none tracking-[-0.02em] tabular-nums', t.value)}>
        {value}
      </p>
      {sub && <p className="mt-1.5 truncate text-[11.5px] leading-4 text-slate-500">{sub}</p>}
      {footer && <div className="mt-3">{footer}</div>}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Badge — generic status/categorisation pill                          */
/* ------------------------------------------------------------------ */
export type BadgeTone = 'slate' | 'cyan' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet';

const badgeTones: Record<BadgeTone, string> = {
  slate:   'bg-white/[0.04] text-slate-300 border-white/[0.08]',
  cyan:    'bg-cyan-400/10 text-cyan-300 border-cyan-400/20',
  blue:    'bg-blue-400/10 text-blue-300 border-blue-400/20',
  emerald: 'bg-emerald-400/10 text-emerald-300 border-emerald-400/20',
  amber:   'bg-amber-400/10 text-amber-300 border-amber-400/20',
  rose:    'bg-rose-400/10 text-rose-300 border-rose-400/20',
  violet:  'bg-violet-400/10 text-violet-300 border-violet-400/20',
};

export const Badge: React.FC<{ tone?: BadgeTone; className?: string; children: React.ReactNode }> = ({
  tone = 'slate',
  className,
  children,
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10.5px] font-medium leading-4',
      badgeTones[tone],
      className
    )}
  >
    {children}
  </span>
);

/* ------------------------------------------------------------------ */
/* VerdictPill — release verdict presentation                          */
/* ------------------------------------------------------------------ */
const verdictStyles: Record<ReleaseVerdict, BadgeTone> = {
  READY_FOR_REVIEW: 'emerald',
  READY_WITH_IDENTIFIED_RISKS: 'amber',
  NOT_READY: 'rose',
  INSUFFICIENT_INFORMATION: 'slate',
};

export const VerdictPill: React.FC<{ verdict: ReleaseVerdict; className?: string }> = ({
  verdict,
  className,
}) => (
  <Badge tone={verdictStyles[verdict] ?? 'slate'} className={cn('uppercase tracking-[0.06em]', className)}>
    {verdict.replace(/_/g, ' ')}
  </Badge>
);

/* ------------------------------------------------------------------ */
/* ProvenanceBadge — where each datum came from                        */
/* ------------------------------------------------------------------ */
const provenanceMeta: Record<DataSource, { label: string; tone: BadgeTone }> = {
  JIRA_REST: { label: 'Jira REST', tone: 'blue' },
  CONFLUENCE_REST: { label: 'Confluence REST', tone: 'violet' },
  BITBUCKET_REST: { label: 'Bitbucket REST', tone: 'cyan' },
  TEAMWORK_GRAPH_API: { label: 'Teamwork Graph', tone: 'emerald' },
  SYNTHESIZED_LOCAL_RELATIONSHIP: { label: 'Synthesized', tone: 'amber' },
  LOCAL_SANDBOX_MOCK: { label: 'Sandbox Mock', tone: 'slate' },
};

export const ProvenanceBadge: React.FC<{ source: DataSource; className?: string }> = ({
  source,
  className,
}) => {
  const meta = provenanceMeta[source] ?? { label: source, tone: 'slate' as BadgeTone };
  return (
    <Badge tone={meta.tone} className={className}>
      <span className="h-1 w-1 rounded-full bg-current" />
      {meta.label}
    </Badge>
  );
};

/* ------------------------------------------------------------------ */
/* Chip — filter toggle                                                */
/* ------------------------------------------------------------------ */
export const Chip: React.FC<{
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  count?: number;
  className?: string;
}> = ({ active, onClick, children, count, className }) => (
  <button
    onClick={onClick}
    className={cn(
      'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[11.5px] font-medium transition-colors duration-150',
      'border focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40',
      active
        ? 'border-cyan-400/30 bg-cyan-400/10 text-cyan-300'
        : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:border-white/[0.14] hover:bg-white/[0.04] hover:text-slate-200',
      className
    )}
  >
    {children}
    {count !== undefined && (
      <span
        className={cn(
          'rounded px-1 text-[10px] font-semibold tabular-nums',
          active ? 'bg-cyan-400/15 text-cyan-300' : 'bg-white/[0.05] text-slate-500'
        )}
      >
        {count}
      </span>
    )}
  </button>
);

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */
export const Button: React.FC<{
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md';
  onClick?: (e: React.MouseEvent) => void;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ variant = 'secondary', size = 'md', onClick, disabled, className, children }) => {
  const variants = {
    primary:
      'bg-slate-100 text-slate-950 hover:bg-white border border-transparent shadow-[0_1px_2px_rgba(0,0,0,0.4)]',
    secondary:
      'border border-white/[0.1] bg-white/[0.03] text-slate-200 hover:border-white/[0.16] hover:bg-white/[0.06]',
    ghost: 'border border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-slate-100',
    danger:
      'border border-rose-400/20 bg-rose-500/90 text-white hover:bg-rose-500',
    success:
      'border border-emerald-400/20 bg-emerald-500 text-emerald-950 hover:bg-emerald-400',
  };
  const sizes = {
    sm: 'h-7 px-2.5 text-[11.5px]',
    md: 'h-8 px-3 text-[12.5px]',
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors duration-150',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40 focus-visible:ring-offset-1 focus-visible:ring-offset-sentinel-950',
        'disabled:cursor-not-allowed disabled:opacity-40',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </button>
  );
};

export const IconButton: React.FC<{
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
}> = ({ icon, label, onClick, active, disabled }) => (
  <button
    onClick={onClick}
    title={label}
    aria-label={label}
    disabled={disabled}
    className={cn(
      'flex h-8 w-8 items-center justify-center rounded-md border transition-colors duration-150',
      'focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40',
      'disabled:cursor-not-allowed disabled:opacity-40',
      active
        ? 'border-cyan-400/30 bg-cyan-400/10 text-cyan-300'
        : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:border-white/[0.14] hover:bg-white/[0.05] hover:text-slate-200'
    )}
  >
    {icon}
  </button>
);

/* ------------------------------------------------------------------ */
/* Inputs                                                              */
/* ------------------------------------------------------------------ */
export const SearchInput: React.FC<{
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  className?: string;
}> = ({ value, onChange, placeholder = 'Search…', icon, className }) => (
  <div className={cn('relative', className)}>
    {icon && (
      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500">
        {icon}
      </span>
    )}
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className={cn(
        'h-8 w-full rounded-md border border-white/[0.09] bg-sentinel-900/70 text-[12.5px] text-slate-100',
        'placeholder:text-slate-500 transition-colors duration-150',
        'focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/10',
        icon ? 'pl-8 pr-2.5' : 'px-2.5'
      )}
    />
  </div>
);

export const Select: React.FC<{
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  className?: string;
  'aria-label'?: string;
}> = ({ value, onChange, options, className, ...rest }) => (
  <select
    value={value}
    onChange={e => onChange(e.target.value)}
    className={cn(
      'h-8 rounded-md border border-white/[0.09] bg-sentinel-900/70 px-2.5 text-[12.5px] text-slate-200',
      'focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/10',
      className
    )}
    {...rest}
  >
    {options.map(o => (
      <option key={o.value} value={o.value} className="bg-sentinel-900">
        {o.label}
      </option>
    ))}
  </select>
);

/* ------------------------------------------------------------------ */
/* Meters                                                              */
/* ------------------------------------------------------------------ */
export const ProgressBar: React.FC<{
  value: number;
  max?: number;
  tone?: TileTone;
  className?: string;
}> = ({ value, max = 100, tone = 'accent', className }) => {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const fill: Record<TileTone, string> = {
    default: 'bg-slate-400',
    critical: 'bg-rose-400',
    warning: 'bg-amber-400',
    success: 'bg-emerald-400',
    accent: 'bg-cyan-400',
  };
  return (
    <div className={cn('h-1 w-full overflow-hidden rounded-full bg-white/[0.06]', className)}>
      <div
        className={cn('h-full rounded-full transition-[width] duration-500', fill[tone])}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

export const ConfidenceMeter: React.FC<{ value: number; className?: string }> = ({
  value,
  className,
}) => (
  <div className={cn('flex items-center gap-2', className)} title={`Confidence ${Math.round(value * 100)}%`}>
    <ProgressBar value={value * 100} tone={value > 0.85 ? 'success' : value > 0.6 ? 'warning' : 'critical'} className="w-10" />
    <span className="text-[10.5px] font-medium tabular-nums text-slate-500">
      {Math.round(value * 100)}%
    </span>
  </div>
);

/* ------------------------------------------------------------------ */
/* States                                                              */
/* ------------------------------------------------------------------ */
export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  hint?: string;
  action?: { label: string; onClick: () => void };
  className?: string;
}> = ({ icon, title, hint, action, className }) => (
  <div className={cn('flex flex-col items-center justify-center py-10 text-center', className)}>
    {icon && (
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.02] text-slate-500">
        {icon}
      </div>
    )}
    <p className="text-[13px] font-medium text-slate-300">{title}</p>
    {hint && <p className="mt-1 max-w-sm text-[11.5px] leading-5 text-slate-500">{hint}</p>}
    {action && (
      <Button variant="secondary" size="sm" onClick={action.onClick} className="mt-4">
        {action.label}
      </Button>
    )}
  </div>
);

export const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div
    className={cn(
      'animate-shimmer rounded-md bg-gradient-to-r from-white/[0.03] via-white/[0.07] to-white/[0.03] bg-[length:400px_100%]',
      className
    )}
  />
);

export const Spinner: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={cn('h-4 w-4 animate-spin', className)} viewBox="0 0 24 24" fill="none">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
);

/* ------------------------------------------------------------------ */
/* EnvKey — monospaced identifier chip                                 */
/* ------------------------------------------------------------------ */
export const EnvKey: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <span
    className={cn(
      'inline-flex items-center rounded border border-white/[0.06] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10.5px] font-medium leading-4 text-slate-300',
      className
    )}
  >
    {children}
  </span>
);

/* Re-export for chains */
export { SeverityBadge };
