/**
 * Crédits obtenus pour un montant en FCFA, arrondis à l'inférieur : même formule que le serveur
 * (floor(montant × 1 000 000 / valeur d'un crédit en µFCFA)). Le serveur fait foi : cette valeur n'est qu'un aperçu.
 */
export function creditsForAmount(amount: number, creditValueMicroXof: number): number {
  if (!Number.isInteger(amount) || amount <= 0 || creditValueMicroXof <= 0) return 0;

  return Math.floor((amount * 1_000_000) / creditValueMicroXof);
}
