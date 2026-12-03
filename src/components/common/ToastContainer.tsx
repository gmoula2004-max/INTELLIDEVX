import React from 'react';
import { useToast } from '../../hooks/useToast';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const icons = {
          success: <CheckCircle2 className="w-4 h-4 text-[#27A644] shrink-0" />,
          error: <AlertCircle className="w-4 h-4 text-[#E5484D] shrink-0" />,
          warning: <AlertTriangle className="w-4 h-4 text-[#D4A017] shrink-0" />,
          info: <Info className="w-4 h-4 text-[#4B9FE1] shrink-0" />
        };

        const borderColors = {
          success: 'border-emerald-200 bg-white/95 text-slate-900 shadow-lg shadow-emerald-500/5',
          error: 'border-rose-200 bg-white/95 text-slate-900 shadow-lg shadow-rose-500/5',
          warning: 'border-amber-200 bg-white/95 text-slate-900 shadow-lg shadow-amber-500/5',
          info: 'border-sky-200 bg-white/95 text-slate-900 shadow-lg shadow-sky-500/5'
        };

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border ${borderColors[toast.type]} backdrop-blur-md transition-all animate-in slide-in-from-bottom-3 duration-150`}
          >
            <div className="mt-0.5">{icons[toast.type]}</div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-semibold text-slate-900">{toast.title}</h4>
              {toast.description && (
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-slate-700 p-1 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
