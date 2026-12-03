import type { ReactNode } from 'react';
import { Clock } from 'lucide-react';
import { Alert } from '@/components/ui';

/** "Waiting for someone else" banner (e.g. interest request pending, review pending). */
export function PendingState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Alert tone="info" title={title} action={action}>
      <span className="sr-only">Pending. </span>
      <Clock
        size={14}
        aria-hidden="true"
        style={{ display: 'inline', verticalAlign: '-2px', marginInlineEnd: 6 }}
      />
      {children}
    </Alert>
  );
}
