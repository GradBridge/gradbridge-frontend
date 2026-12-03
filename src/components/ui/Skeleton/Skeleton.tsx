import { cn } from '@/utils/cn';
import styles from './Skeleton.module.css';

export interface SkeletonProps {
  variant?: 'text' | 'rect' | 'circle';
  width?: string | number;
  height?: string | number;
  /** Number of text lines (variant="text"). */
  lines?: number;
  className?: string;
}

/** Decorative placeholder (aria-hidden). The page-level Loading state announces "Loading". */
export function Skeleton({ variant = 'text', width, height, lines = 1, className }: SkeletonProps) {
  if (variant === 'text' && lines > 1) {
    return (
      <div aria-hidden="true" className={cn(styles.stack, className)}>
        {Array.from({ length: lines }, (_, i) => (
          <span
            key={i}
            className={cn(styles.sk, styles.text)}
            style={{ inlineSize: i === lines - 1 ? '60%' : width }}
          />
        ))}
      </div>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(styles.sk, styles[variant], className)}
      style={{ inlineSize: width, blockSize: height }}
    />
  );
}
