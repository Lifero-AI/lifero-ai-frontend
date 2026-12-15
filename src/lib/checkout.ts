export type CheckoutTarget = { kind: 'internal'; to: string } | { kind: 'external'; url: string };

/**
 * Où envoyer l'utilisateur pour payer. Le lien vient du serveur, mais on ne le suit jamais aveuglément :
 * soit une page de notre propre application, soit une adresse HTTPS externe ; tout le reste
 * (`javascript:`, `data:`, `http:` externe...) est refusé.
 */
export function resolveCheckoutTarget(url: string, currentOrigin: string): CheckoutTarget | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  if (parsed.origin === currentOrigin && (parsed.protocol === 'https:' || parsed.protocol === 'http:')) {
    return { kind: 'internal', to: `${parsed.pathname}${parsed.search}${parsed.hash}` };
  }

  if (parsed.protocol === 'https:') {
    return { kind: 'external', url: parsed.toString() };
  }

  return null;
}

/** Quitte l'application pour la page de paiement du prestataire (isolé pour pouvoir être remplacé dans les tests). */
export function redirectExternal(url: string): void {
  window.location.assign(url);
}

/**
 * Le simulateur de paiement n'existe qu'en développement, ou si on l'active explicitement (démonstration).
 * Le serveur le refuse de toute façon en production : ce n'est qu'une première barrière côté interface.
 */
export function paymentSimulatorEnabled(): boolean {
  return import.meta.env.DEV || import.meta.env.VITE_ENABLE_PAYMENT_SIMULATOR === 'true';
}
