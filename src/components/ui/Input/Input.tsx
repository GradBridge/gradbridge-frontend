import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { FormField } from '../FormField/FormField';
import { cn } from '@/utils/cn';
import styles from './Input.module.css';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  hideLabel?: boolean;
  /** Icon shown inside the field, e.g. a search icon. Decorative. */
  prefixIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, required, hideLabel, prefixIcon, className, id, ...rest },
  ref,
) {
  return (
    <FormField
      label={label}
      hint={hint}
      error={error}
      required={required}
      hideLabel={hideLabel}
      id={id}
      className={className}
    >
      {(c) => (
        <div className={styles.wrap}>
          {prefixIcon && (
            <span className={styles.prefix} aria-hidden="true">
              {prefixIcon}
            </span>
          )}
          <input
            ref={ref}
            {...c}
            className={cn(styles.input, !!prefixIcon && styles.withPrefix, error && styles.invalid)}
            {...rest}
          />
        </div>
      )}
    </FormField>
  );
});
