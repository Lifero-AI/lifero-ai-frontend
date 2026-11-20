import type { TransactionType } from '../types/wallet';

const numbers = new Intl.NumberFormat('fr-FR');
const dates = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });

/** « 5 000 crédits » : les montants sont des entiers, jamais de décimales. */
export function formatCredits(amount: number): string {
  return `${numbers.format(amount)} ${Math.abs(amount) > 1 ? 'crédits' : 'crédit'}`;
}

/** Nombre seul, pour les colonnes de tableau. */
export function formatNumber(amount: number): string {
  return numbers.format(amount);
}

export function formatDateTime(iso: string): string {
  return dates.format(new Date(iso));
}

export const transactionLabels: Record<TransactionType, string> = {
  topup: 'Recharge',
  bonus: 'Bonus',
  consumption: 'Consommation',
  refund: 'Remboursement',
  adjustment: 'Ajustement',
  reversal: 'Annulation',
};
