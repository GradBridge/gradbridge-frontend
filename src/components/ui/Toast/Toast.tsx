import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '@/utils/cn';
import { ToastContext, type ToastApi, type ToastInput, type ToastTone } from './ToastContext';
import styles from './Toast.module.css';

const ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
} as const;

interface Item extends ToastInput {
  id: string;
  tone: ToastTone;
}

/** Toast queue. The region is aria-live="polite"; messages say what happened. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const counter = useRef(0);

  const dismiss = useCallback((id: string) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const show = useCallback(
    (t: ToastInput) => {
      const id = `t${++counter.current}`;
      const tone = t.tone ?? 'info';
      setItems((l) => [...l.slice(-3), { ...t, id, tone }]);
      const duration = t.duration ?? (tone === 'error' ? 8000 : 5000);
      if (duration > 0) setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss],
  );
  const api = useMemo<ToastApi>(
    () => ({
      show,
      dismiss,
      success: (title, message) => show({ tone: 'success', title, message }),
      error: (title, message) => show({ tone: 'error', title, message }),
    }),
    [show, dismiss],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <div
          className={styles.region}
          aria-live="polite"
          aria-atomic="false"
          role="region"
          aria-label="Notifications"
        >
          {items.map((t) => {
            const Icon = ICONS[t.tone];
            return (
              <div key={t.id} className={cn(styles.toast, styles[t.tone])}>
                <Icon className={styles.icon} size={20} aria-hidden="true" />
                <div className={styles.text}>
                  <p className={styles.title}>{t.title}</p>
                  {t.message && <p className={styles.msg}>{t.message}</p>}
                </div>
                <button
                  type="button"
                  className={styles.close}
                  onClick={() => dismiss(t.id)}
                  aria-label={`Dismiss: ${t.title}`}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}
