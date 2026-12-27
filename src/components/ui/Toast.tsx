import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none no-print">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm shadow-xl backdrop-blur-md transition-all ${
            t.type === 'success'
              ? 'bg-zinc-900/95 border-emerald-500/30 text-zinc-100'
              : t.type === 'error'
              ? 'bg-zinc-900/95 border-rose-500/40 text-zinc-100'
              : 'bg-zinc-900/95 border-zinc-700 text-zinc-100'
          }`}
        >
          {t.type === 'success' && <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />}
          {t.type === 'error' && <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" />}
          {t.type === 'info' && <Info className="h-4 w-4 text-sky-400 shrink-0" />}
          <span className="flex-1 text-xs sm:text-sm font-medium">{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="p-1 text-zinc-400 hover:text-zinc-200 rounded-lg"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
