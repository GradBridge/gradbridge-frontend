import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { cn } from '@/utils/cn';
import styles from './Overlay.module.css';

export interface OverlayProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  closeOnBackdrop?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  variant: 'modal' | 'sheet';
  className?: string;
}

/** Accessible dialog: role=dialog, aria-modal, focus trap, Esc, focus return, scroll lock. */
export function Overlay({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  closeOnBackdrop = false,
  initialFocusRef,
  variant,
  className,
}: OverlayProps) {
  const ref = useRef<HTMLDivElement>(null);
  const uid = useId();
  useFocusTrap(ref, open, onClose, initialFocusRef);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div
      role="presentation"
      className={cn(styles.backdrop, variant === 'sheet' && styles.sheetBackdrop)}
      onMouseDown={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-t`}
        aria-describedby={description ? `${uid}-d` : undefined}
        tabIndex={-1}
        className={cn(styles.panel, variant === 'modal' ? styles.modal : styles.sheet, className)}
      >
        <div className={styles.head}>
          <div>
            <h2 id={`${uid}-t`} className={styles.title}>
              {title}
            </h2>
            {description && (
              <p id={`${uid}-d`} className={styles.desc}>
                {description}
              </p>
            )}
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className={styles.body}>{children}</div>
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
