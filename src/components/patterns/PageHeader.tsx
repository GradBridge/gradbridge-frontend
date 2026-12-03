import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';
import styles from './PageHeader.module.css';

export interface PageHeaderProps {
  /** The page's single <h1>. */
  title: ReactNode;
  description?: ReactNode;
  /** The ONE primary action of the page (a Button or a Link styled with buttonStyles). */
  action?: ReactNode;
  /** Small status line under the title: badges, counts. */
  meta?: ReactNode;
  className?: string;
}

export function PageHeader({ title, description, action, meta, className }: PageHeaderProps) {
  return (
    <header className={cn(styles.header, className)}>
      <div className={styles.text}>
        <h1>{title}</h1>
        {meta && <div className={styles.meta}>{meta}</div>}
        {description && <p className={styles.desc}>{description}</p>}
      </div>
      {action && <div className={styles.action}>{action}</div>}
    </header>
  );
}
