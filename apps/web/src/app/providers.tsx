import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useEffect, type ReactNode } from 'react';
import { toast } from 'sonner';

import { ThemeSync } from '@/app/theme';
import { Toaster } from '@/components/ui/sonner';
import { setSessionExpiredHandler } from '@/lib/api-client';

interface ProvidersProps {
  queryClient: QueryClient;
  children: ReactNode;
  /** React Query devtools (dev builds only by default). */
  devtools?: boolean;
}

export function Providers({
  queryClient,
  children,
  devtools = import.meta.env.DEV,
}: ProvidersProps) {
  useEffect(() => {
    setSessionExpiredHandler(() => {
      queryClient.clear();
      toast.error('Your session has expired. Please sign in again.');
    });
    return () => setSessionExpiredHandler(() => {});
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeSync />
      {children}
      <Toaster richColors closeButton position="top-right" />
      {devtools && <ReactQueryDevtools buttonPosition="bottom-left" />}
    </QueryClientProvider>
  );
}
