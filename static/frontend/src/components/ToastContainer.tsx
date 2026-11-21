import React from 'react';
import { X, CheckCircle2, Info, AlertTriangle, XCircle } from 'lucide-react';
import { ToastNotification } from '../types';
import { cn } from '../utils/cn';

const toastMeta = {
  success: { icon: CheckCircle2, className: 'border-emerald-500/30 bg-emerald-950/90 text-emerald-300', iconBg: 'bg-emerald-500/15 text-emerald-400' },
  info:    { icon: Info,        className: 'border-blue-500/30 bg-blue-950/90 text-blue-300',        iconBg: 'bg-blue-500/15 text-blue-400' },
  warn:    { icon: AlertTriangle, className: 'border-amber-500/30 bg-amber-950/90 text-amber-300',    iconBg: 'bg-amber-500/15 text-amber-400' },
  error:   { icon: XCircle,     className: 'border-rose-500/30 bg-rose-950/90 text-rose-300',        iconBg: 'bg-rose-500/15 text-rose-400' },
};

export const ToastContainer: React.FC<{
  toasts: ToastNotification[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => (
  <div className="pointer-events-none fixed bottom-6 right-6 z-[100] flex w-96 flex-col gap-2.5">
    {toasts.map(toast => {
      const meta = toastMeta[toast.type] ?? toastMeta.info;
      const Icon = meta.icon;
      return (
        <div
          key={toast.id}
          className={cn(
            'pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lift backdrop-blur-lg animate-toast-in',
            meta.className
          )}
        >
          <span className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', meta.iconBg)}>
            <Icon size={15} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-slate-100">{toast.title}</p>
            {toast.message && (
              <p className="mt-0.5 break-words text-xs leading-relaxed text-slate-400">{toast.message}</p>
            )}
          </div>
          <button
            onClick={() => onDismiss(toast.id)}
            className="shrink-0 rounded p-1 text-slate-500 transition-colors hover:bg-white/5 hover:text-slate-200"
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      );
    })}
  </div>
);
