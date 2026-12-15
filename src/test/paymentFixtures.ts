import type { Payment, PaymentCountry, PaymentMethod } from '../types/payments';

export const PAYMENT_ID = '11111111-1111-4111-8111-111111111111';

export function paymentMethod(overrides: Partial<PaymentMethod> = {}): PaymentMethod {
  return { id: 'm-mtn', operator_code: 'mtn_momo', operator_name: 'MTN MoMo', min_amount: 500, max_amount: 500000, ...overrides };
}

export function paymentCountry(overrides: Partial<PaymentCountry> = {}): PaymentCountry {
  return { country_code: 'BJ', country_name: 'Bénin', currency: 'XOF', methods: [paymentMethod()], ...overrides };
}

export function payment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: PAYMENT_ID,
    status: 'pending',
    amount: 5000,
    currency: 'XOF',
    credits: 5000,
    method: { country_code: 'BJ', operator_code: 'mtn_momo', operator_name: 'MTN MoMo' },
    created_at: '2026-12-07T09:00:00Z',
    settled_at: null,
    failure_code: null,
    ...overrides,
  };
}
