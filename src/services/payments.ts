import type { DataEnvelope } from '../types/auth';
import type { Payment, PaymentCountry, PaymentMethodsResult, SimulatedOutcome } from '../types/payments';
import { api } from './api';

type MethodsResponse = DataEnvelope<PaymentCountry[]> & { meta: { credit_value_microxof: number } };

/** Moyens de paiement réellement proposables : activés par l'exploitant et dont le prestataire est utilisable. */
export async function fetchPaymentMethods(): Promise<PaymentMethodsResult> {
  const { data } = await api.get<MethodsResponse>('/payments/methods');

  return { countries: data.data, creditValueMicroXof: data.meta.credit_value_microxof };
}

/**
 * Crée un paiement. Une même clé d'idempotence avec le même moyen et le même montant renvoie le paiement déjà
 * créé : réessayer après une coupure de connexion ne peut donc pas créer un second paiement.
 */
export async function createPayment(methodId: string, amount: number, idempotencyKey: string): Promise<Payment> {
  const { data } = await api.post<DataEnvelope<Payment>>(
    '/payments',
    { method_id: methodId, amount },
    { headers: { 'Idempotency-Key': idempotencyKey } },
  );

  return data.data;
}

export async function fetchPayment(id: string): Promise<Payment> {
  const { data } = await api.get<DataEnvelope<Payment>>(`/payments/${id}`);
  return data.data;
}

/** Simulateur de paiement : hors production uniquement (le serveur répond 404 ailleurs). */
export async function simulatePayment(id: string, outcome: SimulatedOutcome): Promise<Payment> {
  const { data } = await api.post<DataEnvelope<Payment>>(`/dev/payments/${id}/simulate`, { outcome });
  return data.data;
}
