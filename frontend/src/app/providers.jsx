import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './query-client.js';
import { AuthProvider } from '@/features/auth/auth-context.jsx';
import { ToastProvider } from '@/components/feedback/toast.jsx';

export function AppProviders({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>{children}</ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
