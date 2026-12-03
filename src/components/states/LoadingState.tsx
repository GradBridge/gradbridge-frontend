import { Skeleton } from '@/components/ui';
import styles from './states.module.css';

export interface LoadingStateProps {
  /** Shape of the content that is loading. */
  variant?: 'page' | 'cards' | 'list' | 'table';
  /** Announced to screen readers. */
  label?: string;
}

/** Skeleton placeholder for a data page. One polite "Loading" announcement; the skeletons are hidden. */
export function LoadingState({ variant = 'page', label = 'Loading' }: LoadingStateProps) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={styles.loading}>
      <span className="sr-only">{label}</span>
      {variant === 'page' && (
        <>
          <Skeleton width="40%" height={32} />
          <Skeleton lines={2} />
          <Skeleton variant="rect" height={160} />
        </>
      )}
      {variant === 'cards' && (
        <div className={styles.cards}>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} variant="rect" height={200} />
          ))}
        </div>
      )}
      {variant === 'list' &&
        Array.from({ length: 5 }, (_, i) => <Skeleton key={i} variant="rect" height={56} />)}
      {variant === 'table' && (
        <>
          <Skeleton variant="rect" height={44} />
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} variant="rect" height={48} />
          ))}
        </>
      )}
    </div>
  );
}
