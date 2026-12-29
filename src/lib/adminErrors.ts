import type { ApiError } from '../services/apiError';
import { describeError } from './formErrors';

/** Message d'une erreur de la console. Le serveur écrit déjà des messages clairs pour ses refus métier. */
export function describeAdminError(error: ApiError): string {
  switch (error.code) {
    case 'admin_required':
      return "Cette action est réservée aux administrateurs de la plateforme.";
    case 'invalid_mfa_code':
      return 'Code incorrect, expiré ou déjà utilisé. Attendez le prochain code de votre application et réessayez.';
    case 'mfa_locked':
      return "Trop d'échecs : la vérification est verrouillée pendant quelques minutes. Réessayez plus tard, ou utilisez un code de secours.";
    case 'too_many_requests':
      return 'Trop de tentatives. Patientez une minute avant de réessayer.';
    case 'exchange_rate_jump':
    case 'invalid_exchange_rate':
    case 'payment_currency_unsupported':
    case 'payment_provider_unknown':
    case 'payment_provider_required':
    case 'payment_limits_invalid':
    case 'model_not_found':
    case 'payment_method_not_found':
      return error.message;
    default:
      return describeError(error);
  }
}

/** Un motif est obligatoire pour toute modification : au moins 5 caractères, enregistrés dans le journal. */
export const isValidReason = (reason: string): boolean => reason.trim().length >= 5;
