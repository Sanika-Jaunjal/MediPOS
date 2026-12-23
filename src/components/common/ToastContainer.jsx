import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useNotification } from '../../context/NotificationContext';

const ICONS = {
  success: { icon: CheckCircle2, bar: 'bg-emerald-500', text: 'text-emerald-600', bg: 'bg-emerald-50' },
  error: { icon: XCircle, bar: 'bg-rose-500', text: 'text-rose-600', bg: 'bg-rose-50' },
  warning: { icon: AlertTriangle, bar: 'bg-amber-500', text: 'text-amber-600', bg: 'bg-amber-50' },
  info: { icon: Info, bar: 'bg-blue-600', text: 'text-blue-600', bg: 'bg-blue-50' },
};

export default function ToastContainer() {
  const { toasts, removeToast } = useNotification();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const cfg = ICONS[toast.type] || ICONS.info;
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            className="pointer-events-auto relative overflow-hidden rounded-xl bg-white border border-slate-200 shadow-xl p-3.5 flex items-start gap-3 animate-slide-in-right"
          >
            <div className={`absolute left-0 top-0 bottom-0 w-1 ${cfg.bar}`} />
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cfg.bg} ${cfg.text}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              {toast.title && <p className="text-sm font-semibold text-[#0b1739]">{toast.title}</p>}
              {toast.message && <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{toast.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
