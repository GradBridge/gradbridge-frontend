import { Check } from 'lucide-react';
import { cn } from '@/utils/cn';
import styles from './Stepper.module.css';

export interface StepperProps {
  steps: Array<{ id: string; label: string }>;
  /** 0-based index of the current step. */
  current: number;
  label?: string;
  className?: string;
}

export function Stepper({ steps, current, label = 'Progress', className }: StepperProps) {
  return (
    <nav aria-label={label} className={className}>
      <ol className={styles.list}>
        {steps.map((s, i) => {
          const state = i < current ? 'done' : i === current ? 'current' : 'upcoming';
          return (
            <li
              key={s.id}
              className={cn(styles.step, styles[state])}
              aria-current={state === 'current' ? 'step' : undefined}
            >
              <span className={styles.dot} aria-hidden="true">
                {state === 'done' ? <Check size={16} /> : i + 1}
              </span>
              <span className={styles.label}>
                {s.label}
                <span className="sr-only">
                  {state === 'done'
                    ? ' (completed)'
                    : state === 'current'
                      ? ' (current step)'
                      : ' (upcoming)'}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
