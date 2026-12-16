import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

export const AUTH_EXPIRED_EVENT = 'auth:expired';

function handleError(error) {
  if (error?.status === 401) window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleError }),
  mutationCache: new MutationCache({ onError: handleError }),
  defaultOptions: {
    queries: {
      staleTime: 15 * 1000,
      gcTime: 5 * 60 * 1000,
      refetchOnWindowFocus: true,
      retry: (failureCount, error) => {
        if (error?.status >= 400 && error?.status < 500) return false;
        return failureCount < 1;
      },
    },
    mutations: { retry: false },
  },
});
