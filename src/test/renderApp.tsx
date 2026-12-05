import { render } from '@testing-library/react';
import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/context/AuthContext';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { ToastProvider } from '@/components/ui';
import { authApi } from '@/services/api';
import { freshDb } from '@/services/mock/testing';
import { createTestRouter, providerFuture } from '@/routes/router';

export const DEMO = {
  student: 'student@fci.kfs.edu.eg',
  student2: 'student2@fci.kfs.edu.eg',
  doctor: 'doctor@fci.kfs.edu.eg',
  company: 'company@nilehealth.example',
  newco: 'newco@example.com',
  admin: 'admin@fci.kfs.edu.eg',
} as const;

/** Renders the real router at `path`, logged in as a demo account (or as a visitor). */
export async function renderApp(path: string, as?: string, prepare?: () => void) {
  sessionStorage.clear();
  localStorage.clear();
  freshDb();
  if (as) {
    await authApi.requestOtp(as);
    const u = await authApi.verifyOtp(as, '123456');
    sessionStorage.setItem('gradbridge.user', JSON.stringify(u));
  }
  prepare?.(); // e.g. change seed data for one test
  const router = createTestRouter([path]);
  const utils = render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <PreferencesProvider>
        <AuthProvider>
          <ToastProvider>
            <RouterProvider router={router} future={providerFuture} />
          </ToastProvider>
        </AuthProvider>
      </PreferencesProvider>
    </QueryClientProvider>,
  );
  return { router, ...utils };
}

/** Make `matchMedia` answer for the three shell breakpoints. */
export function setViewport(width: number) {
  window.matchMedia = ((query: string) => {
    const max = /max-width:\s*(\d+)px/.exec(query);
    const min = /min-width:\s*(\d+)px/.exec(query);
    const matches = (!max || width <= +max[1]) && (!min || width >= +min[1]);
    return {
      matches,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    } as MediaQueryList;
  }) as typeof window.matchMedia;
}
