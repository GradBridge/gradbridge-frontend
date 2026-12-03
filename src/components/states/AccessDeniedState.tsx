import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { EmptyState } from '@/components/ui';

export interface AccessDeniedStateProps {
  title?: string;
  message?: ReactNode;
  /** One safe next action: a link to the person's own home. */
  action?: ReactNode;
  headingLevel?: 1 | 2 | 3;
}

/** Role or privacy mismatch. Says what is wrong and offers one safe way forward. */
export function AccessDeniedState({
  title = 'You do not have access to this page',
  message = 'This page is not available to your account. Nothing was changed.',
  action,
  headingLevel = 1,
}: AccessDeniedStateProps) {
  return (
    <EmptyState
      headingLevel={headingLevel}
      icon={<ShieldAlert size={28} />}
      title={title}
      description={message}
      action={action}
    />
  );
}
