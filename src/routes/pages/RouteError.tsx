import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { NotFound } from './NotFound';
import { ErrorState } from '@/components/states';

/** Router-level error element: 404s get the 404 page, anything else a retry state. */
export function RouteError() {
  const err = useRouteError();
  if (isRouteErrorResponse(err) && err.status === 404) return <NotFound />;
  return (
    <ErrorState
      message="This page could not be shown. Nothing was changed."
      onRetry={() => window.location.reload()}
    />
  );
}
