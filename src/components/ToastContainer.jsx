import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export function ToastContainer({ toasts }) {
  if (!toasts.length) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex flex-col items-end gap-2">
      {toasts.map((t) => {
        const bg =
          t.type === 'success'
            ? 'bg-emerald-600'
            : t.type === 'error'
            ? 'bg-red-600'
            : 'bg-slate-900';
        const Icon =
          t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertCircle : Info;

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium text-white shadow-lg animate-modal-in ${bg}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{t.message}</span>
          </div>
        );
      })}
    </div>
  );
}
