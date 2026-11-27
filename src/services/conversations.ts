import type { AxiosRequestConfig } from 'axios';
import type { DataEnvelope } from '../types/auth';
import type {
  ChatMessage,
  Conversation,
  ConversationPage,
  SendMessagePayload,
  SendMessageResult,
} from '../types/chat';
import { api } from './api';

/**
 * Délai d'un envoi de message. Le serveur attend le fournisseur d'IA jusqu'à 120 s : le client doit attendre
 * plus longtemps. Avec le délai par défaut (30 s), le navigateur abandonnerait alors que le serveur règle
 * quand même l'appel, et l'utilisateur serait facturé sans voir la réponse.
 */
export const SEND_TIMEOUT_MS = 130_000;

type ListResponse = DataEnvelope<Conversation[]> & { meta: { next_cursor: string | null } };

export async function listConversations(cursor: string | null = null, limit = 30): Promise<ConversationPage> {
  const { data } = await api.get<ListResponse>('/conversations', {
    params: { limit, ...(cursor ? { cursor } : {}) },
  });

  return { conversations: data.data, nextCursor: data.meta.next_cursor };
}

export async function createConversation(input: { title?: string; model?: string } = {}): Promise<Conversation> {
  const { data } = await api.post<DataEnvelope<Conversation>>('/conversations', input);
  return data.data;
}

export async function getConversation(id: string): Promise<Conversation> {
  const { data } = await api.get<DataEnvelope<Conversation>>(`/conversations/${id}`);
  return data.data;
}

export async function renameConversation(id: string, title: string): Promise<Conversation> {
  const { data } = await api.patch<DataEnvelope<Conversation>>(`/conversations/${id}`, { title });
  return data.data;
}

export async function deleteConversation(id: string): Promise<void> {
  await api.delete(`/conversations/${id}`);
}

type SendResponse = {
  data: {
    conversation: Conversation;
    user_message: ChatMessage;
    assistant_message: ChatMessage;
    usage: SendMessageResult['usage'];
    wallet: SendMessageResult['wallet'];
  };
  meta: { history_truncated: boolean; persisted: boolean };
};

/** Une clé d'idempotence par tentative : une même clé ne déclenche jamais deux appels au fournisseur. */
export async function sendMessage(
  conversationId: string,
  payload: SendMessagePayload,
  idempotencyKey: string,
  config: AxiosRequestConfig = {},
): Promise<SendMessageResult> {
  const { data } = await api.post<SendResponse>(`/conversations/${conversationId}/messages`, payload, {
    ...config,
    headers: { 'Idempotency-Key': idempotencyKey },
    timeout: SEND_TIMEOUT_MS,
  });

  return {
    conversation: data.data.conversation,
    userMessage: data.data.user_message,
    assistantMessage: data.data.assistant_message,
    usage: data.data.usage,
    wallet: data.data.wallet,
    historyTruncated: data.meta.history_truncated,
    persisted: data.meta.persisted,
  };
}
