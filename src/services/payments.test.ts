import type { InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it } from 'vitest';
import { api } from './api';

// L'adaptateur HTTP est remplacé : on vérifie ce qui PART, sans réseau.
async function capture(call: () => Promise<unknown>, body: unknown) {
  let captured: InternalAxiosRequestConfig | undefined;
  const previous = api.defaults.adapter;
  api.defaults.adapter = async (config) => {
    captured = config;
    return { data: body, status: 200, statusText: 'OK', headers: {}, config };
  };

  try {
    await call();
  } finally {
    api.defaults.adapter = previous;
  }

  return captured!;
}

describe('payments service', () => {
  it('reads the offered methods and the value of a credit', async () => {
    const { fetchPaymentMethods } = await import('./payments');
    const body = { data: [{ country_code: 'BJ', country_name: 'Bénin', currency: 'XOF', methods: [] }], meta: { credit_value_microxof: 1_000_000 } };
    let result: Awaited<ReturnType<typeof fetchPaymentMethods>> | undefined;

    const request = await capture(async () => (result = await fetchPaymentMethods()), body);

    expect(request.url).toBe('/payments/methods');
    expect(result?.creditValueMicroXof).toBe(1_000_000);
    expect(result?.countries[0].country_code).toBe('BJ');
  });

  it('creates a payment with the method, the amount and an idempotency key', async () => {
    const { createPayment } = await import('./payments');

    const request = await capture(() => createPayment('m-1', 5000, 'key-0123456789'), { data: { id: 'p' } });

    expect(request.url).toBe('/payments');
    expect(request.method).toBe('post');
    expect(request.headers.get('Idempotency-Key')).toBe('key-0123456789');
    expect(JSON.parse(request.data as string)).toEqual({ method_id: 'm-1', amount: 5000 });
  });

  it('reads a payment status and posts a simulated outcome', async () => {
    const { fetchPayment, simulatePayment } = await import('./payments');

    expect((await capture(() => fetchPayment('abc'), { data: {} })).url).toBe('/payments/abc');

    const simulated = await capture(() => simulatePayment('abc', 'approved'), { data: {} });
    expect(simulated.url).toBe('/dev/payments/abc/simulate');
    expect(JSON.parse(simulated.data as string)).toEqual({ outcome: 'approved' });
  });
});
