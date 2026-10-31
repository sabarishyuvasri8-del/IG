import React from 'react';
import { CheckCircle2, AlertTriangle, AlertOctagon, Info, X } from 'lucide-react';
import { ToastNotification } from '../types';

interface ToastContainerProps {
  toasts: ToastNotification[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map(toast => {
        const getStyles = () => {
          switch (toast.type) {
            case 'success':
              return {
                bg: 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200',
                icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              };
            case 'warn':
              return {
                bg: 'bg-amber-950/90 border-amber-500/40 text-amber-200',
                icon: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              };
            case 'error':
              return {
                bg: 'bg-rose-950/90 border-rose-500/40 text-rose-200',
                icon: <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0" />
              };
            default:
              return {
                bg: 'bg-slate-900/90 border-cyan-500/40 text-cyan-200',
                icon: <Info className="w-4 h-4 text-cyan-400 shrink-0" />
              };
          }
        };

        const style = getStyles();

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-xl backdrop-blur-md transition-all duration-200 animate-in fade-in slide-in-from-top-2 ${style.bg}`}
          >
            <div className="mt-0.5">{style.icon}</div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold leading-tight">{toast.title}</div>
              {toast.message && (
                <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">{toast.message}</div>
              )}
            </div>
            <button
              onClick={() => onDismiss(toast.id)}
              className="text-slate-400 hover:text-slate-200 transition-colors p-0.5 rounded"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

