import { AlertTriangle } from 'lucide-react';
import { Button, EmptyState } from '@/components/ui';
import { isAppError } from '@/types';
import { S } from '@/utils/strings';

export interface ErrorStateProps {
  /** Overrides the title. */
  title?: string;
  /** What happened, in plain words. Say whether anything was saved. */
  message?: string;
  /** An error thrown by a service call; its message is used when `message` is empty. */
  error?: unknown;
  onRetry?: () => void;
  retrying?: boolean;
  headingLevel?: 1 | 2 | 3;
}

/** Error page state: message + "Try again". Announced to screen readers (role="alert"). */
export function ErrorState({
  title = 'Something went wrong',
  message,
  error,
  onRetry,
  retrying,
  headingLevel = 2,
}: ErrorStateProps) {
  const text =
    message ?? (isAppError(error) ? error.message : 'We could not load this. Nothing was changed.');
  return (
    <div role="alert">
      <EmptyState
        headingLevel={headingLevel}
        icon={<AlertTriangle size={28} />}
        title={title}
        description={text}
        action={
          onRetry && (
            <Button variant="primary" onClick={onRetry} loading={retrying}>
              {S.tryAgain}
            </Button>
          )
        }
      />
    </div>
  );
}
