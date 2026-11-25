import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';
import styles from './Radio.module.css';

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  /** Secondary line, shown inside the card variant. */
  description?: ReactNode;
  /** "card" renders a bordered, selectable card (used for privacy levels). */
  variant?: 'default' | 'card';
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { label, description, variant = 'default', className, id, ...rest },
  ref,
) {
  const auto = useId();
  const rid = id ?? `rd-${auto}`;
  return (
    <label
      htmlFor={rid}
      className={cn(styles.label, variant === 'card' && styles.card, className)}
    >
      <input
        ref={ref}
        id={rid}
        type="radio"
        className={styles.input}
        aria-describedby={description ? `${rid}-d` : undefined}
        {...rest}
      />
      <span className={styles.text}>
        <span className={styles.title}>{label}</span>
        {description && (
          <span id={`${rid}-d`} className={styles.desc}>
            {description}
          </span>
        )}
      </span>
    </label>
  );
});

export interface RadioGroupProps {
  legend: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

/** fieldset + legend wrapper so a set of radios has one accessible name. */
export function RadioGroup({ legend, hint, error, required, children, className }: RadioGroupProps) {
  const auto = useId();
  return (
    <fieldset
      className={cn(styles.group, className)}
      aria-describedby={error ? `${auto}-e` : undefined}
    >
      <legend className={styles.legend}>
        {legend}
        {required && (
          <>
            <span aria-hidden="true"> *</span>
            <span className="sr-only"> (required)</span>
          </>
        )}
      </legend>
      {hint && <p className={styles.hint}>{hint}</p>}
      <div className={styles.items}>{children}</div>
      {error && (
        <p id={`${auto}-e`} className={styles.error}>
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}
    </fieldset>
  );
}
