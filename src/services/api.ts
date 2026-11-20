import axios from 'axios';
import { config } from '../config';
import { useContextStore } from '../stores/contextStore';
import { toApiError } from './apiError';

export const api = axios.create({
  baseURL: config.apiBaseUrl,
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
  timeout: 30_000,
});

/** Valeur de l'en-tête X-Context pour le contexte actif (validé côté serveur à chaque requête). */
export function contextHeader(): string | null {
  const context = useContextStore.getState().activeContext;
  if (!context) return null;

  return context.type === 'organization' ? `organization:${context.id}` : 'personal';
}

api.interceptors.request.use((request) => {
  // Identifiant de corrélation : le backend le conserve et le renvoie (X-Request-Id).
  request.headers.set('X-Request-Id', crypto.randomUUID());

  // Contexte actif (espace personnel ou organisation) ; absent tant qu'aucun n'est choisi.
  const context = contextHeader();
  if (context) request.headers.set('X-Context', context);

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
