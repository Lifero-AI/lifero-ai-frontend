import { toApiError } from '../services/apiError';
import type { Payment } from '../types/payments';
import { describeError } from './formErrors';
import { formatNumber } from './format';

/** Message à montrer quand la création d'un paiement échoue. Aucun de ces échecs n'a débité l'utilisateur. */
export function describePaymentError(error: unknown): string {
  const apiError = toApiError(error);

  switch (apiError.code) {
    case 'amount_out_of_range': {
      const { min_amount, max_amount } = apiError.details as unknown as { min_amount?: number; max_amount?: number };

      return typeof min_amount === 'number' && typeof max_amount === 'number'
        ? `Le montant doit être compris entre ${formatNumber(min_amount)} et ${formatNumber(max_amount)} FCFA.`
        : apiError.message;
    }
    case 'payment_method_unavailable':
      return "Ce moyen de paiement n'est plus disponible. Choisissez-en un autre.";
    case 'forbidden':
      return "Vous n'avez pas la permission de recharger le portefeuille de cet espace. Cette action est réservée au propriétaire et au responsable de la facturation.";
    case 'email_not_verified':
      return "Confirmez d'abord votre adresse e-mail (un lien vous a été envoyé à l'inscription) pour pouvoir recharger votre portefeuille.";
    case 'idempotency_conflict':
      return "Cette demande a déjà été utilisée avec un autre montant. Modifiez le montant puis réessayez.";
    case 'network_error':
    case 'timeout':
      return "La connexion a été interrompue. Vous pouvez réessayer : la demande ne sera pas dupliquée et vous n'avez rien payé tant que vous n'avez pas validé chez l'opérateur.";
    case 'payment_provider_unavailable':
      return apiError.message;
    default:
      return describeError(apiError);
  }
}

type Outcome = { tone: 'success' | 'pending' | 'failure'; title: string; detail: string };

/** Ce que voit l'utilisateur selon le statut du paiement. Un échec précise toujours si quelque chose a été crédité. */
export function describePaymentOutcome(payment: Payment, pollingOver: boolean): Outcome {
  switch (payment.status) {
    case 'succeeded':
      return {
        tone: 'success',
        title: 'Paiement confirmé',
        detail: `${formatNumber(payment.credits)} crédits ont été ajoutés à votre portefeuille.`,
      };
    case 'canceled':
      return { tone: 'failure', title: 'Paiement annulé', detail: "Vous avez annulé le paiement. Aucun montant n'a été crédité." };
    case 'expired':
      return {
        tone: 'failure',
        title: 'Paiement non confirmé',
        detail:
          "Le paiement n'a pas été confirmé dans le délai. Si vous avez été débité, contactez le support avec la référence ci-dessous : nous vérifierons auprès de l'opérateur.",
      };
    case 'failed':
      return { tone: 'failure', title: 'Paiement échoué', detail: describeFailure(payment.failure_code ?? null) };
    case 'pending':
      return pollingOver
        ? {
            tone: 'pending',
            title: 'Confirmation en attente',
            detail: 'Votre opérateur tarde à confirmer. Vous pouvez fermer cette page : le solde sera mis à jour dès la confirmation.',
          }
        : { tone: 'pending', title: 'Confirmation en cours…', detail: "Nous vérifions votre paiement auprès de l'opérateur." };
  }
}

function describeFailure(code: string | null): string {
  switch (code) {
    case 'declined':
      return "Le paiement a été refusé par l'opérateur. Aucun montant n'a été crédité.";
    case 'amount_mismatch':
      return 'Le montant reçu ne correspond pas à celui demandé. Aucun crédit n\'a été ajouté : contactez le support en indiquant la référence ci-dessous.';
    case 'refunded':
      return "Ce paiement a été remboursé. Aucun crédit n'a été ajouté.";
    default:
      return "Le paiement n'a pas abouti. Aucun montant n'a été crédité.";
  }
}
