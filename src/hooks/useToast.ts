import { useState, useCallback } from 'react';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'success' | 'info' | 'warning' | 'error';
  durationMs?: number;
}

let toastListeners: Array<(toasts: ToastMessage[]) => void> = [];
let currentToasts: ToastMessage[] = [];

export const showToast = (toast: Omit<ToastMessage, 'id'>) => {
  const id = 'toast-' + Math.random().toString(36).substring(2, 9);
  const newToast: ToastMessage = { ...toast, id };
  currentToasts = [...currentToasts, newToast];
  toastListeners.forEach((listener) => listener(currentToasts));

  setTimeout(() => {
    currentToasts = currentToasts.filter((t) => t.id !== id);
    toastListeners.forEach((listener) => listener(currentToasts));
  }, toast.durationMs || 4000);
};

export const useToast = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>(currentToasts);

  useState(() => {
    const listener = (newToasts: ToastMessage[]) => {
      setToasts([...newToasts]);
    };
    toastListeners.push(listener);
    return () => {
      toastListeners = toastListeners.filter((l) => l !== listener);
    };
  });

  const removeToast = useCallback((id: string) => {
    currentToasts = currentToasts.filter((t) => t.id !== id);
    toastListeners.forEach((listener) => listener(currentToasts));
  }, []);

  return { toasts, showToast, removeToast };
};
