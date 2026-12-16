import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { cn } from '@/lib/utils.js';

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const notify = useCallback((message, type = 'success') => {
    const id = ++nextId.current;
    setToasts((list) => [...list, { id, message, type }]);
    setTimeout(() => setToasts((list) => list.filter((toast) => toast.id !== id)), 5000);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2">
        {toasts.map((toast) => (
          <p key={toast.id} className={cn('max-w-sm rounded-xl border px-4 py-3 text-sm font-semibold shadow-lg', toast.type === 'error' ? 'border-danger-text bg-danger-bg text-danger-text' : 'border-success-text bg-success-bg text-success-text')}>
            {toast.message}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
