export type MfaStatus = { enrolled: boolean; verified: boolean; verified_until: string | null; recovery_codes_remaining: number };
export type MfaEnrollment = { secret: string; otpauth_uri: string };

export type CheckStatus = 'ok' | 'warn' | 'fail';
export type DeployCheck = { status: CheckStatus; title: string; detail: string; remedy: string | null };

export type Overview = {
  exchange_rate: { rate: string | null; effective_from: string | null; age_hours: number | null; valid: boolean; max_age_hours: number };
  catalog: { models_total: number; models_active: number; providers: { slug: string; name: string; configured: boolean }[] };
  payments: { pending: number; oldest_pending_minutes: number | null; amount_mismatch_30d: number; methods_enabled: number };
  queue: { pending_jobs: number | null; failed_jobs: number | null };
  accounts: { total: number; verified: number; administrators: number };
  deploy_checks: DeployCheck[];
};

export type ExchangeRateEntry = { id: string; rate: string; effective_from: string; source: string; age_hours: number };
export type ExchangeRateInfo = {
  valid: boolean;
  max_age_hours: number;
  max_jump_percent: number;
  current: ExchangeRateEntry | null;
  history: ExchangeRateEntry[];
};

export type AdminModel = {
  slug: string;
  display_name: string;
  status: 'active' | 'disabled' | 'deprecated';
  provider: { slug: string; name: string; configured: boolean };
  context_window: number;
  max_output_tokens: number;
  pricing: { input_usd_per_mtok: string; output_usd_per_mtok: string; margin_bps: number } | null;
  /** Ce que voient réellement les clients. */
  available: boolean;
};

export type AdminPaymentMethod = {
  id: string;
  country_code: string;
  country_name: string;
  currency: string;
  operator_code: string;
  operator_name: string;
  provider: string | null;
  status: 'planned' | 'enabled' | 'disabled';
  min_amount: number;
  max_amount: number;
  /** Ce que voient réellement les utilisateurs. */
  offered: boolean;
};

export type AuditEntry = {
  id: string;
  created_at: string;
  actor: { id: string; name: string; email: string } | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  reason: string | null;
  ip: string | null;
  request_id: string | null;
  metadata: Record<string, unknown> | null;
};
export type AuditPage = { entries: AuditEntry[]; nextCursor: string | null };
