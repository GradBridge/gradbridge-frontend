import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/utils/cn';
import styles from './EmptyState.module.css';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  /** One line: what is empty and why. */
  description?: ReactNode;
  /** ONE safe next action (a Button or Link). */
  action?: ReactNode;
  /** Heading level for the title (default h2; pages that have no h1 can use 1). */
  headingLevel?: 1 | 2 | 3;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  headingLevel = 2,
  className,
}: EmptyStateProps) {
  const H = `h${headingLevel}` as 'h1' | 'h2' | 'h3';
  return (
    <div className={cn(styles.empty, className)}>
      <span className={styles.icon} aria-hidden="true">
        {icon ?? <Inbox size={28} />}
      </span>
      <H className={styles.title}>{title}</H>
      {description && <p className={styles.desc}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
