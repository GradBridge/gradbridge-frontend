import { useId, type ReactNode } from 'react';
import { cn } from '@/utils/cn';
import styles from './FormField.module.css';

export interface FieldControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
  'aria-required'?: true;
}

export interface FormFieldProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  /** Visually hide the label (it stays in the DOM for screen readers). */
  hideLabel?: boolean;
  id?: string;
  className?: string;
  children: (control: FieldControlProps) => ReactNode;
}

/** Visible label + hint + inline error, wired with for / aria-describedby / aria-invalid. */
export function FormField({
  label,
  hint,
  error,
  required,
  hideLabel,
  id,
  className,
  children,
}: FormFieldProps) {
  const auto = useId();
  const fieldId = id ?? `f-${auto}`;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cn(styles.field, className)}>
      <label htmlFor={fieldId} className={cn(styles.label, hideLabel && 'sr-only')}>
        {label}
        {required && (
          <>
            <span aria-hidden="true" className={styles.req}>
              {' '}
              *
            </span>
            <span className="sr-only"> (required)</span>
          </>
        )}
      </label>
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {children({
        id: fieldId,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
        'aria-required': required ? true : undefined,
      })}
      {error && (
        <p id={errorId} className={styles.error}>
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}
    </div>
  );
}
