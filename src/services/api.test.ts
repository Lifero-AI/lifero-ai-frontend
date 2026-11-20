import type { InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useContextStore } from '../stores/contextStore';
import { acmeContext, personalContext } from '../test/fixtures';
import { api, contextHeader } from './api';

/** Capture la requête sortante sans réseau. */
async function sentHeaders(): Promise<Record<string, unknown>> {
  let captured: InternalAxiosRequestConfig | undefined;
  await api.get('/wallet', {
    adapter: async (config) => {
      captured = config;
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    },
  });

  return captured!.headers.toJSON() as Record<string, unknown>;
}

describe('api client headers', () => {
  beforeEach(() => useContextStore.setState({ activeContext: null }));
  afterEach(() => useContextStore.setState({ activeContext: null }));

  it('always sends a fresh X-Request-Id', async () => {
    const first = await sentHeaders();
    const second = await sentHeaders();

    expect(first['X-Request-Id']).toMatch(/^[0-9a-f-]{36}$/);
    expect(first['X-Request-Id']).not.toBe(second['X-Request-Id']);
  });

  it('sends no X-Context until a context is chosen', async () => {
    expect(contextHeader()).toBeNull();
    expect(await sentHeaders()).not.toHaveProperty('X-Context');
  });

  it('sends "personal" for the personal context', async () => {
    useContextStore.setState({ activeContext: personalContext });

    expect((await sentHeaders())['X-Context']).toBe('personal');
  });

  it('sends "organization:<id>" for an organization context', async () => {
    useContextStore.setState({ activeContext: acmeContext });

    expect((await sentHeaders())['X-Context']).toBe('organization:org-acme');
  });

  it('follows the context when it changes', async () => {
    useContextStore.setState({ activeContext: acmeContext });
    expect((await sentHeaders())['X-Context']).toBe('organization:org-acme');

    useContextStore.setState({ activeContext: personalContext });
    expect((await sentHeaders())['X-Context']).toBe('personal');
  });
});
