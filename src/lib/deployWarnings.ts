/** Domaines « de second niveau » courants (`co.uk`, `com.bj`...) : approximation de la liste des suffixes publics. */
const SECOND_LEVEL = new Set(['co', 'com', 'org', 'net', 'gov', 'edu', 'ac', 'gouv', 'or', 'go']);

/** « Site » d'un nom d'hôte (domaine enregistrable), de façon approchée : `api.app.exemple.com` -> `exemple.com`. */
export function siteOf(host: string): string {
  const name = host.toLowerCase();
  if (name === 'localhost' || /^[\d.]+$/.test(name) || name.includes(':')) return name;

  const labels = name.split('.');
  if (labels.length <= 2) return name;

  const last = labels[labels.length - 1];
  const take = last.length === 2 && SECOND_LEVEL.has(labels[labels.length - 2]) ? 3 : 2;

  return labels.slice(-take).join('.');
}

const isLocal = (host: string) => host === 'localhost' || host === '127.0.0.1' || host === '::1';

/**
 * Anomalies de déploiement visibles depuis le navigateur. Affichées dans la console, jamais à l'utilisateur :
 * elles s'adressent à la personne qui déploie. La plus fréquente : le site et l'API sur deux domaines différents,
 * ce qui rend les cookies de session « tiers » (erreur 419 « Votre session a expiré » à chaque connexion).
 */
export function deploymentWarnings(apiBaseUrl: string, pageHost: string, isProduction: boolean): string[] {
  if (!isProduction) return [];

  let apiHost: string;
  try {
    apiHost = new URL(apiBaseUrl).hostname;
  } catch {
    return [`VITE_API_BASE_URL (« ${apiBaseUrl} ») n'est pas une adresse valide.`];
  }

  const warnings: string[] = [];

  if (isLocal(apiHost) && !isLocal(pageHost)) {
    warnings.push(
      "VITE_API_BASE_URL pointe vers localhost dans un build de production. Définissez-la dans les variables d'environnement de l'hébergeur (par exemple https://api.votre-domaine/api/v1), puis redéployez : Vite l'intègre à la compilation.",
    );
  } else if (!isLocal(pageHost) && apiHost !== pageHost && siteOf(apiHost) !== siteOf(pageHost)) {
    warnings.push(
      `Le site (${pageHost}) et l'API (${apiHost}) sont sur deux sites différents (${siteOf(pageHost)} et ${siteOf(apiHost)}). Les cookies de session deviennent des cookies « tiers » : ils sont bloqués ou illisibles, d'où l'erreur « Votre session a expiré » à chaque connexion. Placez l'API sur un sous-domaine du site (par exemple api.${siteOf(pageHost)}) et définissez SESSION_DOMAIN=.${siteOf(pageHost)} côté serveur.`,
    );
  }

  return warnings;
}
