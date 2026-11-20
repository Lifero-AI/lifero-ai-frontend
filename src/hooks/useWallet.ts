import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { fetchTransactions, fetchWallet } from '../services/wallet';
import { useContextStore } from '../stores/contextStore';

/**
 * Le portefeuille dépend du contexte actif : l'identifiant du contexte fait partie de la clé,
 * donc changer d'espace relance la requête. Aucune requête tant qu'aucun contexte n'est validé.
 */
export function useWallet() {
  const contextId = useContextStore((state) => state.activeContext?.id);

  return useQuery({
    queryKey: ['wallet', contextId],
    queryFn: fetchWallet,
    enabled: Boolean(contextId),
  });
}

export function useTransactions() {
  const contextId = useContextStore((state) => state.activeContext?.id);

  return useInfiniteQuery({
    queryKey: ['wallet', contextId, 'transactions'],
    queryFn: ({ pageParam }) => fetchTransactions(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: Boolean(contextId),
  });
}
