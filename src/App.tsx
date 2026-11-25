import { lazy, Suspense } from 'react';
import { BrowserRouter } from 'react-router-dom';

const DevUI = lazy(() => import('./dev/DevUI'));

/** Temporary root: the real router arrives in task 0.5. `/dev/ui` is dev-only. */
export default function App() {
  if (import.meta.env.DEV && window.location.pathname === '/dev/ui') {
    return (
      <BrowserRouter>
        <Suspense fallback={null}>
          <DevUI />
        </Suspense>
      </BrowserRouter>
    );
  }
  return null;
}
