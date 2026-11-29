import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchContexts } from '../services/auth';
import { useCurrentUser } from './useAuth';
import { useContextStore } from '../stores/contextStore';
import type { ActiveContext } from '../types/context';

/**
 * Contextes autorisés par le serveur (espace personnel et organisations).
 * Le contexte actif n'est jamais pris tel quel : il doit exister dans cette liste.
 */
export function useContexts() {
  // Sans utilisateur connecté (déconnexion en cours), aucun contexte ne doit être demandé ni rétabli :
  // l'espace de l'ancien utilisateur ne doit pas revenir en mémoire pour le suivant.
  const { data: user } = useCurrentUser();
  const query = useQuery({ queryKey: ['contexts'], queryFn: fetchContexts, enabled: Boolean(user) });
  const activeContext = useContextStore((state) => state.activeContext);
  const setActiveContext = useContextStore((state) => state.setActiveContext);

  const contexts = query.data ?? [];
  const active: ActiveContext | null = user
    ? (contexts.find((context) => context.id === activeContext?.id) ?? contexts[0] ?? null)
    : null;

  useEffect(() => {
    if (user && active && active.id !== activeContext?.id) setActiveContext(active);
  }, [user, active, activeContext?.id, setActiveContext]);

  return {
    contexts,
    active,
    select: (id: string) => {
      const next = contexts.find((context) => context.id === id);
      if (next) setActiveContext(next);
    },
    isLoading: query.isLoading,
    error: query.error,
  };
}
