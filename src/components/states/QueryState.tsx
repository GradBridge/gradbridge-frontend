import type { ReactNode } from 'react';
import { ErrorState } from './ErrorState';
import { LoadingState, type LoadingStateProps } from './LoadingState';

interface QueryLike<T> {
  data: T | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => unknown;
  isRefetching?: boolean;
}

export interface QueryStateProps<T> {
  query: QueryLike<T>;
  /** Skeleton shape while loading. */
  loading?: LoadingStateProps['variant'];
  /** Return true when `data` has nothing to show. */
  isEmpty?: (data: T) => boolean;
  /** Rendered instead of `children` when empty (use <EmptyState/> with ONE action). */
  empty?: ReactNode;
  /** Custom error title. */
  errorTitle?: string;
  children: (data: T) => ReactNode;
}

/**
 * Loading → Error (with "Try again") → Empty → content. Every data page uses this so the four
 * page states (section 4.4) behave identically.
 */
export function QueryState<T>({
  query,
  loading = 'page',
  isEmpty,
  empty,
  errorTitle,
  children,
}: QueryStateProps<T>) {
  if (query.isPending) return <LoadingState variant={loading} />;
  if (query.isError) {
    return (
      <ErrorState
        title={errorTitle}
        error={query.error}
        onRetry={() => void query.refetch()}
        retrying={query.isRefetching}
      />
    );
  }
  const data = query.data as T;
  if (isEmpty?.(data)) return <>{empty}</>;
  return <>{children(data)}</>;
}
