import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchContexts } from '../services/auth';
import { useContextStore } from '../stores/contextStore';
import type { ActiveContext } from '../types/context';

/**
 * Contextes autorisés par le serveur (espace personnel et organisations).
 * Le contexte actif n'est jamais pris tel quel : il doit exister dans cette liste.
 */
export function useContexts() {
  const query = useQuery({ queryKey: ['contexts'], queryFn: fetchContexts });
  const activeContext = useContextStore((state) => state.activeContext);
  const setActiveContext = useContextStore((state) => state.setActiveContext);

  const contexts = query.data ?? [];
  const active: ActiveContext | null =
    contexts.find((context) => context.id === activeContext?.id) ?? contexts[0] ?? null;

  useEffect(() => {
    if (active && active.id !== activeContext?.id) setActiveContext(active);
  }, [active, activeContext?.id, setActiveContext]);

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
