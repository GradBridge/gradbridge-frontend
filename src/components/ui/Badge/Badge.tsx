import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, MinusCircle, XCircle } from 'lucide-react';
import { cn } from '@/utils/cn';
import styles from './Badge.module.css';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const ICONS = {
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
  info: Info,
  neutral: MinusCircle,
} as const;

export interface BadgeProps {
  tone?: BadgeTone;
  /** Override the default icon, or pass `null` to hide it. Text is always shown. */
  icon?: ReactNode | null;
  children: ReactNode;
  className?: string;
}

/** Status pill: icon + text, so colour is never the only signal. */
export function Badge({ tone = 'neutral', icon, children, className }: BadgeProps) {
  const Icon = ICONS[tone];
  return (
    <span className={cn(styles.badge, styles[tone], className)}>
      {icon === null ? null : (icon ?? <Icon size={14} aria-hidden="true" />)}
      <span>{children}</span>
    </span>
  );
}
