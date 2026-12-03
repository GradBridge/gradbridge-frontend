import { cn } from '@/utils/cn';
import styles from './Avatar.module.css';

export interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  /** Decorative when the name is written next to it. */
  decorative?: boolean;
  className?: string;
}

export function initials(name: string): string {
  const parts = name
    .replace(/^(dr|prof|eng)\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export function Avatar({ name, size = 'md', decorative, className }: AvatarProps) {
  return (
    <span
      className={cn(styles.avatar, styles[size], className)}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
    >
      <span aria-hidden="true">{initials(name)}</span>
    </span>
  );
}
