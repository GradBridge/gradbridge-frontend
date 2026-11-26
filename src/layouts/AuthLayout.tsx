import { Outlet } from 'react-router-dom';

/** Placeholder until task 0.6 builds the real layout. */
export function AuthLayout() {
  return (
    <main id="main" tabIndex={-1}>
      <Outlet />
    </main>
  );
}
