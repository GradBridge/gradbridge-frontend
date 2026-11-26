import type { ReactNode } from 'react';
import { Card } from '@/components/ui';
import { cn } from '@/utils/cn';
import styles from './StatCard.module.css';

export interface StatCardProps {
  label: string;
  value: ReactNode;
  /** One short line: what the number means or how it changed. Written as text. */
  helper?: ReactNode;
  icon?: ReactNode;
  /** Makes the whole card a link to the detail screen. */
  to?: string;
  tone?: 'default' | 'warning' | 'danger' | 'success';
  className?: string;
}

export function StatCard({
  label,
  value,
  helper,
  icon,
  to,
  tone = 'default',
  className,
}: StatCardProps) {
  return (
    <Card to={to} className={cn(styles.card, styles[tone], className)}>
      <div className={styles.top}>
        <p className={styles.label}>{label}</p>
        {icon && (
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      <p className={styles.value}>{value}</p>
      {helper && <p className={styles.helper}>{helper}</p>}
    </Card>
  );
}
