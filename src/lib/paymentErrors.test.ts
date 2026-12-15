import { describe, expect, it } from 'vitest';
import { ApiError } from '../services/apiError';
import { describePaymentError, describePaymentOutcome } from './paymentErrors';
import { payment } from '../test/paymentFixtures';

const err = (code: string, status: number | null, message = 'm', details: Record<string, unknown> = {}) =>
  new ApiError({ code, status, message, details: details as Record<string, string[]> });

describe('describePaymentError', () => {
  it('gives the limits when the amount is out of range', () => {
    const text = describePaymentError(err('amount_out_of_range', 422, 'x', { min_amount: 500, max_amount: 500000 })).replace(/\s/g, ' ');

    expect(text).toContain('500');
    expect(text).toContain('500 000');
  });

  it('explains the permission rule and the unavailable method', () => {
    expect(describePaymentError(err('forbidden', 403))).toContain('propriétaire');
    expect(describePaymentError(err('payment_method_unavailable', 404))).toContain('Choisissez-en un autre');
  });

  it('says a retry after a lost connection is safe', () => {
    for (const code of ['network_error', 'timeout']) {
      expect(describePaymentError(err(code, null))).toContain('ne sera pas dupliquée');
    }
  });

  it('relays the server message when the provider could not create the payment', () => {
    expect(describePaymentError(err('payment_provider_unavailable', 502, "Aucun montant n'a été débité."))).toContain("Aucun montant n'a été débité");
  });

  it('handles anything else', () => {
    expect(describePaymentError(new Error('boom')).length).toBeGreaterThan(0);
  });
});

describe('describePaymentOutcome', () => {
  it('confirms a success with the credits added', () => {
    const outcome = describePaymentOutcome(payment({ status: 'succeeded', credits: 5000 }), false);

    expect(outcome.tone).toBe('success');
    expect(outcome.detail.replace(/\s/g, ' ')).toContain('5 000 crédits');
  });

  it('distinguishes a pending payment from a pending payment that polling gave up on', () => {
    expect(describePaymentOutcome(payment(), false).title).toContain('en cours');
    expect(describePaymentOutcome(payment(), true).title).toContain('en attente');
    expect(describePaymentOutcome(payment(), true).detail).toContain('Vous pouvez fermer');
  });

  it.each([
    ['declined', /refusé par l'opérateur/],
    ['amount_mismatch', /ne correspond pas/],
    ['refunded', /remboursé/],
    ['provider_error', /n'a pas abouti/],
    [null, /n'a pas abouti/],
  ])('explains a failure (%s) and says nothing was credited', (code, expected) => {
    const outcome = describePaymentOutcome(payment({ status: 'failed', failure_code: code }), false);

    expect(outcome.tone).toBe('failure');
    expect(outcome.detail).toMatch(expected);
    expect(outcome.detail).toMatch(/Aucun (montant|crédit)/);
  });

  it('covers canceled and expired payments', () => {
    expect(describePaymentOutcome(payment({ status: 'canceled' }), false).detail).toContain('annulé');
    const expired = describePaymentOutcome(payment({ status: 'expired' }), false);
    expect(expired.detail).toContain('contactez le support');
    expect(expired.detail).toContain('référence');
  });
});
