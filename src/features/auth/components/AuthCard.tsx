import type { ReactNode } from 'react';
import styles from './AuthCard.module.css';

/** Centered card used by every auth step. The title is the page's only h1. */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className={styles.wrap}>
      <section className={styles.card} aria-labelledby="auth-title">
        <h1 id="auth-title" className={styles.title}>
          {title}
        </h1>
        {description && <p className={styles.desc}>{description}</p>}
        {children}
      </section>
      {footer}
    </div>
  );
}
