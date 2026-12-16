import type { ActiveContext } from '../types/context';
import type { DataEnvelope, LoginPayload, RegisterPayload, ResetPasswordPayload, User, VerifyEmailParams } from '../types/auth';
import { api, ensureCsrfCookie } from './api';
import { ApiError } from './apiError';

/** Compte connecté, ou null si la session n'existe pas (401). */
export async function fetchMe(): Promise<User | null> {
  try {
    const { data } = await api.get<DataEnvelope<User>>('/me');
    return data.data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function fetchContexts(): Promise<ActiveContext[]> {
  const { data } = await api.get<DataEnvelope<ActiveContext[]>>('/contexts');
  return data.data;
}

// Sanctum (SPA) : le cookie CSRF est obtenu avant toute requête qui modifie la session.
export async function login(payload: LoginPayload): Promise<User> {
  await ensureCsrfCookie();
  const { data } = await api.post<DataEnvelope<User>>('/auth/login', payload);
  return data.data;
}

/**
 * Inscription neutre (ADR-0013) : le serveur répond toujours « e-mail envoyé », que l'adresse existe déjà ou non,
 * et ne connecte personne. L'utilisateur confirme son adresse par le lien reçu, puis se connecte.
 */
export async function register(payload: RegisterPayload): Promise<void> {
  await ensureCsrfCookie();
  await api.post('/auth/register', payload);
}

/** Réponse toujours identique : on n'apprend jamais si un compte existe pour cette adresse. */
export async function forgotPassword(email: string): Promise<void> {
  await ensureCsrfCookie();
  await api.post('/auth/forgot-password', { email });
}

/** Change le mot de passe ; le serveur ferme alors toutes les sessions du compte. */
export async function resetPassword(payload: ResetPasswordPayload): Promise<void> {
  await ensureCsrfCookie();
  await api.post('/auth/reset-password', payload);
}

/** Consomme le lien de vérification reçu par e-mail (le serveur contrôle signature et expiration). */
export async function verifyEmail(params: VerifyEmailParams): Promise<void> {
  await ensureCsrfCookie();
  await api.post('/auth/email/verify', params);
}

export async function resendVerification(): Promise<'verification_sent' | 'already_verified'> {
  await ensureCsrfCookie();
  const { data } = await api.post<DataEnvelope<{ status: 'verification_sent' | 'already_verified' }>>('/auth/email/verification-notification');
  return data.data.status;
}

export async function logout(): Promise<void> {
  await ensureCsrfCookie();
  await api.post('/auth/logout');
}
