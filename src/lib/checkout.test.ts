import { afterEach, describe, expect, it, vi } from 'vitest';
import { paymentSimulatorEnabled, resolveCheckoutTarget } from './checkout';

const origin = 'https://app.lifero.example';

describe('resolveCheckoutTarget', () => {
  it('sends the user to an external HTTPS payment page', () => {
    expect(resolveCheckoutTarget('https://process.fedapay.com/tok_1?x=1', origin)).toEqual({
      kind: 'external',
      url: 'https://process.fedapay.com/tok_1?x=1',
    });
  });

  it('keeps a page of our own application inside the application', () => {
    expect(resolveCheckoutTarget(`${origin}/app/wallet/recharge/simulator?payment=abc`, origin)).toEqual({
      kind: 'internal',
      to: '/app/wallet/recharge/simulator?payment=abc',
    });
    expect(resolveCheckoutTarget('http://localhost:5173/app/x', 'http://localhost:5173')).toEqual({ kind: 'internal', to: '/app/x' });
  });

  it('refuses every dangerous or insecure destination', () => {
    for (const url of [
      'javascript:alert(1)',
      'data:text/html;base64,PHNjcmlwdD4=',
      'http://evil.example/pay',
      'ftp://evil.example/pay',
      '//evil.example/pay',
      'pas une adresse',
      '',
    ]) {
      expect(resolveCheckoutTarget(url, origin), url).toBeNull();
    }
  });

  it('does not mistake a look-alike host for our own origin', () => {
    expect(resolveCheckoutTarget('https://app.lifero.example.evil.test/app', origin)).toEqual({
      kind: 'external',
      url: 'https://app.lifero.example.evil.test/app',
    });
    expect(resolveCheckoutTarget('http://app.lifero.example/app', origin)).toBeNull();
  });
});

describe('paymentSimulatorEnabled', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('is on in development', () => {
    vi.stubEnv('DEV', true);
    expect(paymentSimulatorEnabled()).toBe(true);
  });

  it('is off in a production build unless explicitly enabled', () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('VITE_ENABLE_PAYMENT_SIMULATOR', '');
    expect(paymentSimulatorEnabled()).toBe(false);

    vi.stubEnv('VITE_ENABLE_PAYMENT_SIMULATOR', 'true');
    expect(paymentSimulatorEnabled()).toBe(true);

    vi.stubEnv('VITE_ENABLE_PAYMENT_SIMULATOR', 'yes');
    expect(paymentSimulatorEnabled()).toBe(false);
  });
});
