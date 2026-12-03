import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import type { Role } from '@/types';
import { loginUrl, safeNext } from './paths';
import { AccessDenied } from './pages/AccessDenied';

/** Logged-out visitors go to /login?next=<where they wanted to go>. */
export function RequireAuth() {
  const { isAuthenticated } = useAuth();
  const loc = useLocation();
  if (!isAuthenticated)
    return <Navigate to={loginUrl(loc.pathname + loc.search + loc.hash)} replace />;
  return <Outlet />;
}

/** Wrong role renders the Access denied page in place (the URL does not change). */
export function RequireRole({ roles }: { roles: Array<Exclude<Role, 'visitor'>> }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to={loginUrl(loc.pathname + loc.search + loc.hash)} replace />;
  if (!roles.includes(user.role)) return <AccessDenied />;
  return <Outlet />;
}

/** Login/Register: already logged-in users are sent to their own home. */
export function RedirectIfAuthenticated({ to }: { to: (role: Role) => string }) {
  const { user } = useAuth();
  const { search } = useLocation();
  if (user)
    return (
      <Navigate to={safeNext(new URLSearchParams(search).get('next')) ?? to(user.role)} replace />
    );
  return <Outlet />;
}
