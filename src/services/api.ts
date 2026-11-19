import axios from 'axios';
import { config } from '../config';
import { toApiError } from './apiError';

export const api = axios.create({
  baseURL: config.apiBaseUrl,
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
  timeout: 30_000,
});

// Identifiant de corrélation : le backend le conserve et le renvoie (X-Request-Id).
api.interceptors.request.use((request) => {
  request.headers.set('X-Request-Id', crypto.randomUUID());
  return request;
});

// Toute erreur sort sous forme d'ApiError (code, message, details, requestId).
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(toApiError(error)),
);

/**
 * Sanctum (SPA) : à appeler avant le premier POST d'authentification pour
 * obtenir le cookie CSRF. La route est à la racine du domaine de l'API.
 */
export async function ensureCsrfCookie(): Promise<void> {
  const origin = new URL(config.apiBaseUrl).origin;
  try {
    await axios.get(`${origin}/sanctum/csrf-cookie`, { withCredentials: true });
  } catch (error) {
    throw toApiError(error);
  }
}
