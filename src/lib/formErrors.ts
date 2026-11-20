import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';
import { ApiError, toApiError } from '../services/apiError';

/**
 * Affecte les erreurs de validation du serveur (422) à leurs champs et renvoie
 * le message général à afficher pour tout autre échec (ou null s'il n'y en a pas).
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly FieldPath<T>[],
): string | null {
  const apiError = toApiError(error);

  if (apiError.status === 422 && apiError.code === 'validation_error') {
    let placed = false;
    for (const field of fields) {
      const messages = apiError.details[field];
      if (messages?.length) {
        setError(field, { type: 'server', message: messages[0] });
        placed = true;
      }
    }
    if (placed) return null;
  }

  return describeError(apiError);
}

export function describeError(error: ApiError): string {
  switch (error.status) {
    case 429:
      return 'Trop de tentatives. Réessayez dans quelques instants.';
    case 419:
      return 'Votre session a expiré. Rechargez la page puis réessayez.';
    default: {
      const reference = error.requestId ? ` (référence : ${error.requestId})` : '';
      return `${error.message}${reference}`;
    }
  }
}
