import React from 'react';
import { X, CheckCircle2, Info, AlertTriangle, XCircle } from 'lucide-react';
import { ToastNotification } from '../types';
import { cn } from '../utils/cn';

const toastMeta = {
  success: { icon: CheckCircle2, accent: 'text-apple-greenText', iconBg: 'bg-[#34c759]/14 text-apple-greenText' },
  info:    { icon: Info,         accent: 'text-apple-accentText', iconBg: 'bg-[#007aff]/12 text-apple-accentText' },
  warn:    { icon: AlertTriangle,accent: 'text-apple-orangeText', iconBg: 'bg-[#ff9500]/14 text-apple-orangeText' },
  error:   { icon: XCircle,      accent: 'text-apple-redText',    iconBg: 'bg-[#ff3b30]/14 text-apple-redText' },
};

export const ToastContainer: React.FC<{
  toasts: ToastNotification[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => (
  <div className="pointer-events-none fixed bottom-24 right-4 sm:bottom-6 sm:right-6 z-[100] flex w-[min(92vw,360px)] flex-col gap-2.5">
    {toasts.map(toast => {
      const meta = toastMeta[toast.type] ?? toastMeta.info;
      const Icon = meta.icon;
      return (
        <div
          key={toast.id}
          role="status"
          className={cn(
            'apple-glass pointer-events-auto flex items-start gap-3 rounded-[18px] p-3.5 shadow-apple-sheet animate-toast-in'
          )}
        >
          <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full', meta.iconBg)}>
            <Icon size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-semibold text-apple-label">{toast.title}</p>
            {toast.message && (
              <p className="mt-0.5 break-words text-[12.5px] leading-snug text-apple-label2">{toast.message}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-apple-label2 transition-colors hover:bg-apple-fill2 hover:text-apple-label"
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      );
    })}
  </div>
);
