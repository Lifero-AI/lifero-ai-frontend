import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../services/apiError';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // Pas de nouvel essai sur une erreur client (4xx) : elle ne changera pas.
        retry: (failureCount, error) =>
          !(error instanceof ApiError && error.status !== null && error.status < 500) && failureCount < 2,
      },
    },
  });
}
