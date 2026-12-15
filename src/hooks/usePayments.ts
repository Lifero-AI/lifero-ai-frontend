import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { createPayment, fetchPayment, fetchPaymentMethods, simulatePayment } from '../services/payments';
import { ApiError } from '../services/apiError';
import { useContextStore } from '../stores/contextStore';
import type { Payment, SimulatedOutcome } from '../types/payments';

/** Suivi du statut d'un paiement : toutes les 2,5 s pendant une minute. Réglable pour les tests. */
export const pollConfig = { intervalMs: 2500, windowMs: 60_000 };

export function usePaymentMethods() {
  return useQuery({ queryKey: ['payment-methods'], queryFn: fetchPaymentMethods });
}

export function useCreatePayment() {
  return useMutation({
    mutationFn: ({ methodId, amount, key }: { methodId: string; amount: number; key: string }) => createPayment(methodId, amount, key),
  });
}

/**
 * Statut d'un paiement. Tant qu'il est en attente, on l'interroge régulièrement pendant une minute :
 * le serveur le relit chez le prestataire sans attendre le webhook. Seul ce statut fait foi.
 */
/** `pollUntil` : instant (ms) au-delà duquel on cesse d'interroger automatiquement. */
export function usePayment(id: string | null, pollUntil: number) {
  const contextId = useContextStore((state) => state.activeContext?.id);
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['payment', contextId, id],
    queryFn: () => fetchPayment(id as string),
    enabled: Boolean(contextId && id),
    refetchInterval: (current) => (current.state.data?.status === 'pending' && Date.now() < pollUntil ? pollConfig.intervalMs : false),
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 1,
  });

  // Le solde a changé dès que le paiement est confirmé : portefeuille et historique sont à relire.
  const status = query.data?.status;
  useEffect(() => {
    if (status === 'succeeded') {
      void queryClient.invalidateQueries({ queryKey: ['wallet'] });
    }
  }, [status, queryClient]);

  return query;
}

export function useSimulatePayment() {
  const queryClient = useQueryClient();
  const contextId = useContextStore((state) => state.activeContext?.id);

  return useMutation({
    mutationFn: ({ id, outcome }: { id: string; outcome: SimulatedOutcome }) => simulatePayment(id, outcome),
    onSuccess: (payment: Payment) => {
      queryClient.setQueryData(['payment', contextId, payment.id], payment);
      void queryClient.invalidateQueries({ queryKey: ['wallet'] });
    },
  });
}
