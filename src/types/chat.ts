/** Message d'une conversation (GET /conversations/{id}). `id` est null si le serveur n'a pas pu l'enregistrer. */
export type ChatMessage = {
  id: string | null;
  role: 'user' | 'assistant';
  content: string;
  /** identifiant public du modèle, pour les réponses de l'assistant */
  model: string | null;
  finish_reason: string | null;
  /** crédits prélevés pour cette réponse (assistant uniquement) */
  credits_charged: number | null;
  created_at: string;
};

export type Conversation = {
  id: string;
  title: string | null;
  model: { id: string; display_name: string } | null;
  last_message_at: string | null;
  created_at: string;
  /** présent uniquement quand la conversation est lue en détail */
  messages?: ChatMessage[];
};

export type ConversationPage = {
  conversations: Conversation[];
  nextCursor: string | null;
};

export type SendMessagePayload = {
  content: string;
  model: string;
  max_tokens?: number;
  temperature?: number;
  system?: string;
};

export type SendMessageResult = {
  conversation: Conversation;
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
  usage: { input_tokens: number | null; output_tokens: number | null; credits_charged: number };
  wallet: { balance: number; available: number };
  /** l'historique transmis au modèle a été raccourci pour limiter le coût */
  historyTruncated: boolean;
  /** false si la réponse n'a pas pu être enregistrée dans l'historique */
  persisted: boolean;
};
