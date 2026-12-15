import { describe, expect, it } from 'vitest';
import { ApiError } from '../services/apiError';
import { describeSendError } from './chatErrors';

const err = (code: string, status: number | null, message = 'm', details: Record<string, unknown> = {}) =>
  new ApiError({ code, status, message, details: details as Record<string, string[]> });

describe('describeSendError', () => {
  it('gives the figures for insufficient credits and offers the wallet', () => {
    const info = describeSendError(err('insufficient_credits', 402, 'x', { required: 1500, available: 12 }));

    expect(info.suggestWallet).toBe(true);
    expect(info.message).toContain('insuffisants');
    expect(info.message.replace(/\s/g, ' ')).toContain('1 500');
    expect(info.message).toContain("pas été facturé");
  });

  it('still works when the server gives no figures', () => {
    expect(describeSendError(err('insufficient_credits', 402)).message).toContain('insuffisants');
  });

  it('says plainly that unavailable models and context overflows cost nothing', () => {
    expect(describeSendError(err('model_unavailable', 404)).message).toContain("pas été facturé");
    expect(describeSendError(err('context_window_exceeded', 422)).message).toContain("pas été facturé");
  });

  it('warns the user that a lost connection may have been processed', () => {
    for (const code of ['network_error', 'timeout']) {
      expect(describeSendError(err(code, null)).message).toContain('peut-être été traité');
    }
  });

  it('relays the server message for other errors, with the request reference', () => {
    const info = describeSendError(new ApiError({ code: 'provider_unavailable', status: 502, message: 'Indisponible.', requestId: 'req-12345678' }));

    expect(info.message).toContain('Indisponible.');
    expect(info.message).toContain('req-12345678');
    expect(info.suggestWallet).toBeUndefined();
  });

  it('handles non-API errors', () => {
    expect(describeSendError(new Error('boom')).message.length).toBeGreaterThan(0);
  });
});
