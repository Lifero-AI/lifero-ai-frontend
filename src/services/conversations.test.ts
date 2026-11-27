import type { InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it } from 'vitest';
import { api } from './api';
import { SEND_TIMEOUT_MS, sendMessage } from './conversations';

async function captureSend() {
  let captured: InternalAxiosRequestConfig | undefined;
  const result = await sendMessage('c-1', { content: 'Bonjour', model: 'anthropic/claude-sonnet-5-5' }, 'key-0123456789', {
    adapter: async (config: InternalAxiosRequestConfig) => {
      captured = config;
      return {
        data: {
          data: {
            conversation: { id: 'c-1', title: 'T', model: null, last_message_at: null, created_at: '2026-11-23T09:00:00Z' },
            user_message: { id: 'u', role: 'user', content: 'Bonjour', model: null, finish_reason: null, credits_charged: null, created_at: '2026-11-23T09:00:00Z' },
            assistant_message: { id: 'a', role: 'assistant', content: 'Salut', model: 'anthropic/claude-sonnet-5-5', finish_reason: 'stop', credits_charged: 9, created_at: '2026-11-23T09:00:01Z' },
            usage: { input_tokens: 1200, output_tokens: 800, credits_charged: 9 },
            wallet: { balance: 4991, available: 4991 },
          },
          meta: { history_truncated: true, persisted: true },
        },
        status: 201,
        statusText: 'Created',
        headers: {},
        config,
      };
    },
  } as never);

  return { captured: captured!, result };
}

describe('sendMessage', () => {
  it('waits longer than the server does for the AI provider (130 s, never the default 30 s)', async () => {
    const { captured } = await captureSend();

    expect(SEND_TIMEOUT_MS).toBe(130_000);
    expect(api.defaults.timeout).toBe(30_000);
    expect(captured.timeout).toBe(SEND_TIMEOUT_MS);
    expect(captured.timeout).toBeGreaterThan(120_000);
  });

  it('sends the idempotency key and posts to the conversation', async () => {
    const { captured } = await captureSend();

    expect(captured.url).toBe('/conversations/c-1/messages');
    expect(captured.method).toBe('post');
    expect(captured.headers.get('Idempotency-Key')).toBe('key-0123456789');
    expect(JSON.parse(captured.data as string)).toEqual({ content: 'Bonjour', model: 'anthropic/claude-sonnet-5-5' });
  });

  it('flattens the response and the meta flags', async () => {
    const { result } = await captureSend();

    expect(result.assistantMessage.content).toBe('Salut');
    expect(result.userMessage.role).toBe('user');
    expect(result.usage.credits_charged).toBe(9);
    expect(result.wallet.balance).toBe(4991);
    expect(result.historyTruncated).toBe(true);
    expect(result.persisted).toBe(true);
  });
});
