import React from 'react';
import { RiskSeverity, RiskClassification, ReleaseVerdict, DataSource } from '../types';
import { SeverityBadge } from './SeverityBadge';

/* ------------------------------------------------------------------ */
/* Utility                                                             */
/* ------------------------------------------------------------------ */
export const cn = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(' ');

/* ------------------------------------------------------------------ */
/* Card — Content-layer grouped cell (no Liquid Glass)                 */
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
      'rounded-[20px] border border-apple-separator bg-apple-cell shadow-apple-card',
      className
    )}
  >
    {(title || subtitle || headerActions) && (
      <header className="flex items-start justify-between gap-4 border-b border-apple-separator px-5 py-3.5">
        <div className="min-w-0">
          {title && (
            <h2 className="text-[15px] font-semibold leading-5 tracking-[-0.01em] text-apple-label">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="mt-0.5 text-[12px] leading-4 text-apple-label2">{subtitle}</p>
          )}
        </div>
        {headerActions && <div className="flex shrink-0 items-center gap-2">{headerActions}</div>}
      </header>
    )}
    <div className={cn('p-5', bodyClassName)}>{children}</div>
  </section>
);

/* ------------------------------------------------------------------ */
/* PageHeader — Apple Title 1 / Large Title header                     */
/* ------------------------------------------------------------------ */
export const PageHeader: React.FC<{
  title: string;
  description?: string;
  actions?: React.ReactNode;
  eyebrow?: string;
}> = ({ title, description, actions, eyebrow }) => (
  <div className="flex flex-wrap items-end justify-between gap-4 pb-1">
    <div className="min-w-0">
      {eyebrow && (
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-apple-accentText">
          {eyebrow}
        </p>
      )}
      <h1 className="text-[28px] font-bold leading-[34px] tracking-[-0.02em] text-apple-label">
        {title}
      </h1>
      {description && (
        <p className="mt-1 max-w-2xl text-[14px] leading-5 text-apple-label2">{description}</p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

/* ------------------------------------------------------------------ */
/* StatTile — Apple grouped KPI tile                                   */
/* ------------------------------------------------------------------ */
type TileTone = 'default' | 'critical' | 'warning' | 'success' | 'accent';

const tileToneStyles: Record<TileTone, { icon: string; value: string; dot: string }> = {
  default:  { icon: 'text-apple-label2',     value: 'text-apple-label',      dot: 'bg-apple-label3' },
  critical: { icon: 'text-apple-redText',    value: 'text-apple-redText',    dot: 'bg-apple-red' },
  warning:  { icon: 'text-apple-orangeText', value: 'text-apple-orangeText', dot: 'bg-apple-orange' },
  success:  { icon: 'text-apple-greenText',  value: 'text-apple-greenText',  dot: 'bg-apple-green' },
  accent:   { icon: 'text-apple-accentText', value: 'text-apple-accentText', dot: 'bg-apple-accent' },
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
        'rounded-[20px] border border-apple-separator bg-apple-cell p-4 sm:p-5 shadow-apple-card',
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[12px] font-medium text-apple-label2">
          <span className={cn('h-2 w-2 rounded-full', t.dot)} aria-hidden="true" />
          {label}
        </p>
        {icon && <span className={cn('shrink-0', t.icon)}>{icon}</span>}
      </div>
      <p className={cn('mt-2.5 text-[28px] font-bold leading-none tracking-[-0.02em] tabular-nums', t.value)}>
        {value}
      </p>
      {sub && <p className="mt-1.5 truncate text-[12px] leading-4 text-apple-label2">{sub}</p>}
      {footer && <div className="mt-3">{footer}</div>}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Badge — Semantic status pill (never color-only when paired)         */
/* ------------------------------------------------------------------ */
export type BadgeTone = 'slate' | 'cyan' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet';

const badgeTones: Record<BadgeTone, string> = {
  slate:   'bg-apple-fill2 text-apple-label2 border-transparent',
  cyan:    'bg-[#007aff]/12 text-apple-accentText border-[#007aff]/20',
  blue:    'bg-[#007aff]/12 text-apple-accentText border-[#007aff]/20',
  emerald: 'bg-[#34c759]/14 text-apple-greenText border-[#34c759]/25',
  amber:   'bg-[#ff9500]/14 text-apple-orangeText border-[#ff9500]/25',
  rose:    'bg-[#ff3b30]/14 text-apple-redText border-[#ff3b30]/25',
  violet:  'bg-[#af52de]/14 text-[#8322b5] dark:text-[#da8fff] border-[#af52de]/25',
};

export const Badge: React.FC<{ tone?: BadgeTone; className?: string; children: React.ReactNode }> = ({
  tone = 'slate',
  className,
  children,
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold leading-4',
      badgeTones[tone],
      className
    )}
  >
    {children}
  </span>
);

/* ------------------------------------------------------------------ */
/* VerdictPill                                                         */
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
  <Badge tone={verdictStyles[verdict] ?? 'slate'} className={cn('tracking-[0.02em]', className)}>
    {verdict.replace(/_/g, ' ')}
  </Badge>
);

/* ------------------------------------------------------------------ */
/* ProvenanceBadge                                                     */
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
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {meta.label}
    </Badge>
  );
};

/* ------------------------------------------------------------------ */
/* Chip — Apple pill filter toggle                                     */
/* ------------------------------------------------------------------ */
export const Chip: React.FC<{
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  count?: number;
  className?: string;
}> = ({ active, onClick, children, count, className }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={cn(
      'inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-medium transition-all duration-150 ease-apple active:scale-[0.97]',
      active
        ? 'bg-apple-accentFill text-white shadow-sm'
        : 'bg-apple-fill2 text-apple-label2 hover:bg-apple-fill hover:text-apple-label',
      className
    )}
  >
    {children}
    {count !== undefined && (
      <span
        className={cn(
          'rounded-full px-1.5 py-px text-[11px] font-semibold tabular-nums',
          active ? 'bg-white/20 text-white' : 'bg-apple-cell text-apple-label2'
        )}
      >
        {count}
      </span>
    )}
  </button>
);

/* ------------------------------------------------------------------ */
/* Buttons — Prominent / Tinted / Plain / Destructive                  */
/* ------------------------------------------------------------------ */
export const Button: React.FC<{
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md';
  onClick?: (e: React.MouseEvent) => void;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
  type?: 'button' | 'submit' | 'reset';
}> = ({ variant = 'secondary', size = 'md', onClick, disabled, className, children, type = 'button' }) => {
  const variants = {
    primary:
      'bg-apple-accentFill text-white hover:opacity-95 shadow-sm',
    secondary:
      'bg-apple-fill2 text-apple-accentText hover:bg-apple-fill',
    ghost:
      'bg-transparent text-apple-accentText hover:bg-apple-fill2',
    danger:
      'bg-apple-red text-white hover:opacity-95',
    success:
      'bg-apple-green text-white hover:opacity-95',
  };
  const sizes = {
    sm: 'min-h-[34px] px-3 text-[13px]',
    md: 'min-h-[40px] px-4 text-[14px]',
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-[12px] font-semibold transition-all duration-150 ease-apple active:scale-[0.97]',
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
    type="button"
    onClick={onClick}
    title={label}
    aria-label={label}
    disabled={disabled}
    className={cn(
      'flex h-9 w-9 min-h-[36px] min-w-[36px] items-center justify-center rounded-full transition-all duration-150 ease-apple active:scale-[0.95]',
      'disabled:cursor-not-allowed disabled:opacity-40',
      active
        ? 'bg-apple-accentFill text-white'
        : 'bg-apple-fill2 text-apple-label2 hover:bg-apple-fill hover:text-apple-label'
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
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-apple-label2">
        {icon}
      </span>
    )}
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className={cn(
        'h-9 min-h-[36px] w-full rounded-[10px] border-0 bg-apple-fill2 text-[14px] text-apple-label',
        'placeholder:text-[var(--placeholder)] transition-colors duration-150',
        'focus:outline-none focus:ring-2 focus:ring-apple-accent',
        icon ? 'pl-9 pr-3' : 'px-3'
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
      'h-9 min-h-[36px] rounded-[10px] border-0 bg-apple-fill2 px-3 text-[13.5px] font-medium text-apple-label',
      'focus:outline-none focus:ring-2 focus:ring-apple-accent',
      className
    )}
    {...rest}
  >
    {options.map(o => (
      <option key={o.value} value={o.value} className="bg-apple-cell text-apple-label">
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
    default: 'bg-apple-label3',
    critical: 'bg-apple-red',
    warning: 'bg-apple-orange',
    success: 'bg-apple-green',
    accent: 'bg-apple-accentFill',
  };
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-apple-fill2', className)}>
      <div
        className={cn('h-full rounded-full transition-[width] duration-500 ease-apple', fill[tone])}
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
    <ProgressBar
      value={value * 100}
      tone={value > 0.85 ? 'success' : value > 0.6 ? 'warning' : 'critical'}
      className="w-12"
    />
    <span className="text-[12px] font-medium tabular-nums text-apple-label2">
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
  <div className={cn('flex flex-col items-center justify-center py-12 text-center', className)}>
    {icon && (
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-apple-fill2 text-apple-label2">
        {icon}
      </div>
    )}
    <p className="text-[15px] font-semibold text-apple-label">{title}</p>
    {hint && <p className="mt-1 max-w-sm text-[13px] leading-5 text-apple-label2">{hint}</p>}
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
      'animate-shimmer rounded-[12px] bg-gradient-to-r from-apple-fill2 via-apple-fill to-apple-fill2 bg-[length:400px_100%]',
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
      'inline-flex items-center rounded-[6px] bg-apple-fill2 px-1.5 py-0.5 font-mono text-[11.5px] font-medium leading-4 text-apple-label',
      className
    )}
  >
    {children}
  </span>
);

export { SeverityBadge };
