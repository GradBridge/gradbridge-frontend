import { useId, type ReactNode } from 'react';
import { cn } from '@/utils/cn';
import styles from './Switch.module.css';

export interface SwitchProps {
  label: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  id?: string;
}

/** role="switch". State is also written as text ("On"/"Off"), never colour alone. */
export function Switch({
  label,
  description,
  checked,
  onChange,
  disabled,
  className,
  id,
}: SwitchProps) {
  const auto = useId();
  const sid = id ?? `sw-${auto}`;
  return (
    <div className={cn(styles.row, className)}>
      <div className={styles.text}>
        <span id={`${sid}-l`} className={styles.label}>
          {label}
        </span>
        {description && (
          <span id={`${sid}-d`} className={styles.desc}>
            {description}
          </span>
        )}
      </div>
      <button
        id={sid}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${sid}-l`}
        aria-describedby={description ? `${sid}-d` : undefined}
        disabled={disabled}
        className={cn(styles.button, checked && styles.on)}
        onClick={() => onChange(!checked)}
      >
        <span className={styles.track} aria-hidden="true">
          <span className={styles.thumb} />
        </span>
        <span className={styles.state} aria-hidden="true">
          {checked ? 'On' : 'Off'}
        </span>
      </button>
    </div>
  );
}
