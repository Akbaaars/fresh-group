import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useFreshStore } from '../state/FreshStoreContext';
import type { ToastTone } from '../types/freshgroup';

const TONE_STYLES: Record<
  ToastTone,
  { container: string; iconColor: string; titleColor: string; descColor: string }
> = {
  success: {
    container: 'bg-[#FFFFFF] border-[#059669] shadow-md',
    iconColor: 'text-[#059669]',
    titleColor: 'text-[#0F172A]',
    descColor: 'text-[#475569]',
  },
  warning: {
    container: 'bg-[#FFFBEB] border-[#D97706] shadow-md',
    iconColor: 'text-[#B45309]',
    titleColor: 'text-[#0F172A]',
    descColor: 'text-[#78350F]',
  },
  error: {
    container: 'bg-[#FEF2F2] border-[#DC2626] shadow-md',
    iconColor: 'text-[#DC2626]',
    titleColor: 'text-[#0F172A]',
    descColor: 'text-[#991B1B]',
  },
  info: {
    container: 'bg-[#FFFFFF] border-[#0F172A] shadow-md',
    iconColor: 'text-[#0F172A]',
    titleColor: 'text-[#0F172A]',
    descColor: 'text-[#475569]',
  },
};

function ToastIcon({ tone, className }: { tone: ToastTone; className: string }) {
  switch (tone) {
    case 'success':
      return <CheckCircle2 className={className} strokeWidth={1.75} aria-hidden="true" />;
    case 'warning':
      return <AlertTriangle className={className} strokeWidth={1.75} aria-hidden="true" />;
    case 'error':
      return <XCircle className={className} strokeWidth={1.75} aria-hidden="true" />;
    case 'info':
      return <Info className={className} strokeWidth={1.75} aria-hidden="true" />;
  }
}

export function ToastStack() {
  const { toasts, dismissToast } = useFreshStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-0 top-14 z-50 mx-auto flex w-full max-w-[412px] flex-col gap-2 px-3 sm:top-16"
    >
      {toasts.map((toast) => {
        const style = TONE_STYLES[toast.tone];
        return (
          <div
            key={toast.id}
            role={toast.tone === 'warning' || toast.tone === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border p-3 transition-transform duration-150 ${style.container}`}
          >
            <ToastIcon tone={toast.tone} className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`} />
            <div className="min-w-0 flex-1">
              <p className={`text-xs font-bold leading-snug ${style.titleColor}`}>{toast.title}</p>
              {toast.description && (
                <p className={`mt-0.5 text-xs leading-relaxed ${style.descColor}`}>
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label={`Tutup notifikasi: ${toast.title}`}
              className="-mr-1.5 -mt-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#475569] hover:bg-[#0F172A]/5 hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
