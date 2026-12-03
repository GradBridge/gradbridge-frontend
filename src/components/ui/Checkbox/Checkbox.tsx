import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';
import styles from './Checkbox.module.css';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, hint, error, className, id, ...rest },
  ref,
) {
  const auto = useId();
  const cid = id ?? `cb-${auto}`;
  const describedBy = [hint ? `${cid}-hint` : '', error ? `${cid}-error` : '']
    .filter(Boolean)
    .join(' ');
  return (
    <div className={cn(styles.wrap, className)}>
      <label htmlFor={cid} className={styles.label}>
        <input
          ref={ref}
          id={cid}
          type="checkbox"
          className={styles.input}
          aria-describedby={describedBy || undefined}
          aria-invalid={error ? true : undefined}
          {...rest}
        />
        <span>{label}</span>
      </label>
      {hint && (
        <p id={`${cid}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${cid}-error`} className={styles.error}>
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}
    </div>
  );
});
