import type { ChatMessage, Conversation, SendMessageResult } from '../types/chat';

export function chatMessage(overrides: Partial<ChatMessage> = {}): ChatMessage {
  return {
    id: 'm-1',
    role: 'user',
    content: 'Bonjour',
    model: null,
    finish_reason: null,
    credits_charged: null,
    created_at: '2026-11-23T09:00:00Z',
    ...overrides,
  };
}

export function conversation(overrides: Partial<Conversation> = {}): Conversation {
  return {
    id: 'c-1',
    title: 'Ma conversation',
    model: { id: 'anthropic/claude-sonnet-5-5', display_name: 'Claude Sonnet 5.5' },
    last_message_at: '2026-11-23T09:00:00Z',
    created_at: '2026-11-23T08:59:00Z',
    ...overrides,
  };
}

/** Réponse du serveur à un envoi réussi. */
export function sendResult(question: string, answer: string, overrides: Partial<SendMessageResult> = {}): SendMessageResult {
  const conv = overrides.conversation ?? conversation({ title: question.slice(0, 60) });

  return {
    conversation: conv,
    userMessage: chatMessage({ id: 'u-new', role: 'user', content: question }),
    assistantMessage: chatMessage({
      id: 'a-new',
      role: 'assistant',
      content: answer,
      model: 'anthropic/claude-sonnet-5-5',
      finish_reason: 'stop',
      credits_charged: 9,
    }),
    usage: { input_tokens: 1200, output_tokens: 800, credits_charged: 9 },
    wallet: { balance: 4991, available: 4991 },
    historyTruncated: false,
    persisted: true,
    ...overrides,
  };
}
