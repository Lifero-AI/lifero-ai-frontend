import type {
  AdminModel,
  AdminPaymentMethod,
  AuditPage,
  ExchangeRateEntry,
  ExchangeRateInfo,
  MfaEnrollment,
  MfaStatus,
  Overview,
} from '../types/admin';
import type { DataEnvelope } from '../types/auth';
import { api } from './api';

// Toute écriture exige un motif (enregistré dans le journal d'audit) ; le serveur le refuse sinon.

export async function getMfaStatus(): Promise<MfaStatus> {
  const { data } = await api.get<DataEnvelope<MfaStatus>>('/admin/mfa');
  return data.data;
}

export async function enrollMfa(): Promise<MfaEnrollment> {
  const { data } = await api.post<DataEnvelope<MfaEnrollment>>('/admin/mfa/enroll');
  return data.data;
}

export async function confirmMfa(code: string): Promise<string[]> {
  const { data } = await api.post<DataEnvelope<{ recovery_codes: string[] }>>('/admin/mfa/confirm', { code });
  return data.data.recovery_codes;
}

export async function verifyMfa(input: { code: string } | { recovery_code: string }): Promise<string> {
  const { data } = await api.post<DataEnvelope<{ verified_until: string }>>('/admin/mfa/verify', input);
  return data.data.verified_until;
}

export async function lockMfa(): Promise<MfaStatus> {
  const { data } = await api.post<DataEnvelope<MfaStatus>>('/admin/mfa/lock');
  return data.data;
}

export async function getOverview(): Promise<Overview> {
  const { data } = await api.get<DataEnvelope<Overview>>('/admin/overview');
  return data.data;
}

export async function getExchangeRate(): Promise<ExchangeRateInfo> {
  const { data } = await api.get<DataEnvelope<ExchangeRateInfo>>('/admin/exchange-rate');
  return data.data;
}

export async function publishExchangeRate(input: { rate: string; reason: string; confirm_large_change: boolean }): Promise<ExchangeRateEntry> {
  const { data } = await api.post<DataEnvelope<ExchangeRateEntry>>('/admin/exchange-rate', input);
  return data.data;
}

export async function syncCatalog(reason: string): Promise<Record<string, unknown>> {
  const { data } = await api.post<DataEnvelope<Record<string, unknown>>>('/admin/catalog/sync', { reason });
  return data.data;
}

export async function listAdminModels(): Promise<AdminModel[]> {
  const { data } = await api.get<DataEnvelope<AdminModel[]>>('/admin/models');
  return data.data;
}

export async function setModelStatus(slug: string, status: 'active' | 'disabled', reason: string): Promise<void> {
  // L'identifiant d'un modèle contient une barre oblique (anthropic/claude-…) : on encode chaque segment.
  const path = slug.split('/').map(encodeURIComponent).join('/');
  await api.patch(`/admin/models/${path}`, { status, reason });
}

export async function listAdminPaymentMethods(): Promise<AdminPaymentMethod[]> {
  const { data } = await api.get<DataEnvelope<AdminPaymentMethod[]>>('/admin/payment-methods');
  return data.data;
}

export async function syncPaymentMethods(reason: string): Promise<Record<string, unknown>> {
  const { data } = await api.post<DataEnvelope<Record<string, unknown>>>('/admin/payment-methods/sync', { reason });
  return data.data;
}

export async function enablePaymentMethod(
  id: string,
  input: { provider: string; min_amount: number; max_amount: number; reason: string },
): Promise<void> {
  await api.post(`/admin/payment-methods/${id}/enable`, input);
}

export async function disablePaymentMethod(id: string, reason: string): Promise<void> {
  await api.post(`/admin/payment-methods/${id}/disable`, { reason });
}

type AuditResponse = DataEnvelope<AuditPage['entries']> & { meta: { next_cursor: string | null } };

export async function listAuditLogs(params: { action?: string; cursor?: string | null }): Promise<AuditPage> {
  const { data } = await api.get<AuditResponse>('/admin/audit-logs', {
    params: { limit: 30, ...(params.action ? { action: params.action } : {}), ...(params.cursor ? { cursor: params.cursor } : {}) },
  });

  return { entries: data.data, nextCursor: data.meta.next_cursor };
}
