import { createContext } from 'react';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastInput {
  tone?: ToastTone;
  title: string;
  message?: string;
  /** ms; 0 = stays until dismissed. Default 5000 (errors 8000). */
  duration?: number;
}

export interface ToastApi {
  show: (toast: ToastInput) => string;
  success: (title: string, message?: string) => string;
  error: (title: string, message?: string) => string;
  dismiss: (id: string) => void;
}

export const ToastContext = createContext<ToastApi | null>(null);
