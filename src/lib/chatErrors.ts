import { ApiError, toApiError } from '../services/apiError';
import { describeError } from './formErrors';
import { formatNumber } from './format';

export type ChatErrorInfo = {
  message: string;
  /** Proposer un lien vers le portefeuille (crédits insuffisants). */
  suggestWallet?: boolean;
};

/**
 * Message à montrer quand l'envoi d'un message échoue. Chaque cas dit clairement si l'utilisateur a été
 * facturé : tout échec du fournisseur ou du serveur avant la réponse ne coûte rien.
 */
export function describeSendError(error: unknown): ChatErrorInfo {
  const apiError = toApiError(error);

  switch (apiError.code) {
    case 'insufficient_credits': {
      const { required, available } = apiError.details as unknown as { required?: number; available?: number };
      const figures =
        typeof required === 'number' && typeof available === 'number'
          ? ` Il en faut ${formatNumber(required)} pour cette demande, ${formatNumber(available)} sont disponibles.`
          : '';

      return { message: `Vos crédits sont insuffisants pour cette demande.${figures} Vous n'avez pas été facturé.`, suggestWallet: true };
    }
    case 'model_unavailable':
      return { message: "Ce modèle n'est pas disponible pour le moment. Choisissez-en un autre. Vous n'avez pas été facturé." };
    case 'context_window_exceeded':
      return { message: 'Cette conversation est trop longue pour ce modèle. Démarrez une nouvelle conversation. Vous n\'avez pas été facturé.' };
    case 'conversation_full':
      return { message: apiError.message };
    case 'forbidden':
      return { message: "Vous n'avez pas la permission d'utiliser l'IA dans cet espace." };
    case 'network_error':
    case 'timeout':
      return {
        message:
          'La connexion a été interrompue. Votre message a peut-être été traité : la conversation vient d\'être relue, vérifiez avant de renvoyer.',
      };
    default:
      return { message: describeError(apiError) };
  }
}

export function isRetryableLater(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 429 || error.status === 503);
}
