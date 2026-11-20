import { isAxiosError } from 'axios';
import type { ApiErrorBody } from '../types/api';

/** Erreur normalisée : les composants ne manipulent jamais d'erreur Axios brute. */
export class ApiError extends Error {
  readonly status: number | null;
  readonly code: string;
  readonly details: Record<string, string[]>;
  readonly requestId: string | null;

  constructor(init: {
    message: string;
    code: string;
    status: number | null;
    details?: Record<string, string[]>;
    requestId?: string | null;
  }) {
    super(init.message);
    this.name = 'ApiError';
    this.code = init.code;
    this.status = init.status;
    this.details = init.details ?? {};
    this.requestId = init.requestId ?? null;
  }
}

function isApiErrorBody(data: unknown): data is ApiErrorBody {
  return (
    typeof data === 'object' &&
    data !== null &&
    typeof (data as ApiErrorBody).code === 'string' &&
    typeof (data as ApiErrorBody).message === 'string'
  );
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (isAxiosError(error)) {
    const response = error.response;

    if (response && isApiErrorBody(response.data)) {
      const body = response.data;
      const headerId = response.headers?.['x-request-id'];
      return new ApiError({
        message: body.message,
        code: body.code,
        status: response.status,
        details: body.details as Record<string, string[]>,
        requestId: body.request_id ?? (typeof headerId === 'string' ? headerId : null),
      });
    }

    if (response) {
      return new ApiError({
        message: 'Réponse inattendue du serveur.',
        code: 'unexpected_response',
        status: response.status,
      });
    }

    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new ApiError({ message: 'Le serveur met trop de temps à répondre.', code: 'timeout', status: null });
    }

    return new ApiError({ message: 'Impossible de joindre le serveur.', code: 'network_error', status: null });
  }

  return new ApiError({ message: 'Une erreur inattendue est survenue.', code: 'unknown_error', status: null });
}
