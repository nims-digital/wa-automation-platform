import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

let idCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((t) => t.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback(
    (message, type = 'info') => {
      const id = ++idCounter;
      setToasts((t) => [...t, { id, message, type }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss]
  );

  const toast = {
    success: (msg) => push(msg, 'success'),
    error: (msg) => push(msg, 'error'),
    info: (msg) => push(msg, 'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 w-80">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 shadow-lg text-sm animate-in fade-in slide-in-from-bottom-2 ${
              t.type === 'success'
                ? 'bg-sage-50 border-sage-200 text-sage-700 dark:bg-sage-900/40 dark:border-sage-700 dark:text-sage-300'
                : t.type === 'error'
                ? 'bg-danger-100 border-danger-500/30 text-danger-500 dark:bg-danger-500/10 dark:border-danger-500/40 dark:text-red-300'
                : 'bg-ink-900 border-ink-800 text-ink-50'
            }`}
          >
            {t.type === 'success' && <CheckCircle2 size={18} className="shrink-0 mt-0.5" />}
            {t.type === 'error' && <XCircle size={18} className="shrink-0 mt-0.5" />}
            {t.type === 'info' && <Info size={18} className="shrink-0 mt-0.5" />}
            <span className="flex-1">{t.message}</span>
            <button onClick={() => dismiss(t.id)} className="opacity-60 hover:opacity-100">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
