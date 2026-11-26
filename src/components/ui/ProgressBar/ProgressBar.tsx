import { cn } from '@/utils/cn';
import styles from './ProgressBar.module.css';

export type ProgressTone = 'default' | 'success' | 'warning' | 'danger';

export interface ProgressBarProps {
  value: number; // 0..100
  /** Accessible name, e.g. "Overall progress". */
  label: string;
  tone?: ProgressTone;
  /** Text beside the bar. Defaults to "NN%". */
  valueText?: string;
  className?: string;
}

/** The value is always written as text beside the bar. */
export function ProgressBar({
  value,
  label,
  tone = 'default',
  valueText,
  className,
}: ProgressBarProps) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={cn(styles.row, className)}>
      <div
        className={styles.track}
        role="progressbar"
        aria-label={label}
        aria-valuenow={v}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={valueText ?? `${v}%`}
      >
        <div className={cn(styles.fill, styles[tone])} style={{ inlineSize: `${v}%` }} />
      </div>
      <span className={styles.value}>{valueText ?? `${v}%`}</span>
    </div>
  );
}
