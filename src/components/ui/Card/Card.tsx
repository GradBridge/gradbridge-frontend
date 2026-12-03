import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';
import styles from './Card.module.css';

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  header?: ReactNode;
  footer?: ReactNode;
  /** Makes the WHOLE card one link (a real <a>, keyboard focusable). */
  to?: string;
  as?: ElementType;
  padded?: boolean;
  children?: ReactNode;
}

export function Card({
  header,
  footer,
  to,
  as: Tag = 'div',
  padded = true,
  className,
  children,
  ...rest
}: CardProps) {
  const inner = (
    <>
      {header && <div className={styles.header}>{header}</div>}
      {children !== undefined && (
        <div className={cn(styles.body, !padded && styles.flush)}>{children}</div>
      )}
      {footer && <div className={styles.footer}>{footer}</div>}
    </>
  );
  if (to) {
    return (
      <Link to={to} className={cn(styles.card, styles.clickable, className)}>
        {inner}
      </Link>
    );
  }
  return (
    <Tag className={cn(styles.card, className)} {...rest}>
      {inner}
    </Tag>
  );
}
