import type { ActiveContext } from '../types/context';
import type { DataEnvelope, LoginPayload, RegisterPayload, User } from '../types/auth';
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

export async function register(payload: RegisterPayload): Promise<User> {
  await ensureCsrfCookie();
  const { data } = await api.post<DataEnvelope<User>>('/auth/register', payload);
  return data.data;
}

export async function logout(): Promise<void> {
  await ensureCsrfCookie();
  await api.post('/auth/logout');
}
