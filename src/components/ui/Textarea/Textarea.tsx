import { forwardRef, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { FormField } from '../FormField/FormField';
import { cn } from '@/utils/cn';
import styles from './Textarea.module.css';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  hideLabel?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, required, hideLabel, className, id, rows = 4, ...rest },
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
        <textarea
          ref={ref}
          rows={rows}
          {...c}
          className={cn(styles.textarea, error && styles.invalid)}
          {...rest}
        />
      )}
    </FormField>
  );
});
