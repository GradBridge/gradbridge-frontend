import { useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/context/AuthContext';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { ToastProvider } from '@/components/ui';
import { isAppError } from '@/types';
import { createAppRouter, providerFuture } from '@/routes';

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // retry only dropped connections, never validation / permission errors
        retry: (count, err) => isAppError(err) && err.code === 'NETWORK' && count < 1,
      },
    },
  });
}

export default function App() {
  const [queryClient] = useState(makeQueryClient);
  const [router] = useState(createAppRouter);
  return (
    <QueryClientProvider client={queryClient}>
      <PreferencesProvider>
        <AuthProvider>
          <ToastProvider>
            <RouterProvider router={router} future={providerFuture} />
          </ToastProvider>
        </AuthProvider>
      </PreferencesProvider>
    </QueryClientProvider>
  );
}
