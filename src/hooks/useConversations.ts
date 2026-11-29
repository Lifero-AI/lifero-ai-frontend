import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import {
  createConversation,
  deleteConversation,
  getConversation,
  listConversations,
  sendMessage,
} from '../services/conversations';
import { ApiError } from '../services/apiError';
import { useContextStore } from '../stores/contextStore';
import type { Conversation, SendMessageResult } from '../types/chat';

/** Les conversations dépendent du contexte actif : son identifiant fait partie de chaque clé. */
function useContextId(): string | undefined {
  return useContextStore((state) => state.activeContext?.id);
}

export function useConversations() {
  const contextId = useContextId();

  return useInfiniteQuery({
    queryKey: ['conversations', contextId],
    queryFn: ({ pageParam }) => listConversations(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: Boolean(contextId),
  });
}

export function useConversation(id: string | undefined) {
  const contextId = useContextId();

  return useQuery({
    queryKey: ['conversation', contextId, id],
    queryFn: () => getConversation(id as string),
    enabled: Boolean(contextId && id),
    staleTime: 30_000,
    // Une conversation introuvable le restera : inutile de réessayer.
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 1,
  });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();
  const contextId = useContextId();

  return useMutation({
    mutationFn: (id: string) => deleteConversation(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: ['conversation', contextId, id] });
      void queryClient.invalidateQueries({ queryKey: ['conversations', contextId] });
    },
  });
}

type SendInput = { conversationId: string | null; content: string; model: string };

/**
 * Envoie un message. Dans une nouvelle conversation, la conversation est créée d'abord ; si l'envoi échoue,
 * la conversation créée est réutilisée à la tentative suivante (pas de conversations vides en double).
 */
export function useSendMessage() {
  const queryClient = useQueryClient();
  const contextId = useContextId();
  const created = useRef<string | null>(null);

  return useMutation({
    mutationFn: async ({ conversationId, content, model }: SendInput): Promise<SendMessageResult> => {
      let id = conversationId;
      if (id === null) {
        created.current ??= (await createConversation({ model })).id;
        id = created.current;
      }

      return sendMessage(id, { content, model }, crypto.randomUUID());
    },
    onSuccess: (result) => {
      created.current = null;

      queryClient.setQueryData<Conversation>(['conversation', contextId, result.conversation.id], (old) => ({
        ...result.conversation,
        messages: [...(old?.messages ?? []), result.userMessage, result.assistantMessage],
      }));
      void queryClient.invalidateQueries({ queryKey: ['conversations', contextId] });
      // Le solde a changé : portefeuille et historique des transactions sont à relire.
      void queryClient.invalidateQueries({ queryKey: ['wallet'] });
    },
    onError: (error, variables) => {
      // Connexion coupée : le serveur a peut-être traité le message. On relit la conversation pour le savoir.
      const id = variables.conversationId ?? created.current;
      if (id && error instanceof ApiError && (error.code === 'network_error' || error.code === 'timeout')) {
        void queryClient.invalidateQueries({ queryKey: ['conversation', contextId, id] });
      }
    },
  });
}
