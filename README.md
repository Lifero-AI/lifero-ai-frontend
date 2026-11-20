# Lifero AI — Frontend Web

Application web React + TypeScript de Lifero AI : interface Jarvis, espaces personnels/organisations, portefeuille, abonnements et console développeur. Elle consomme l'API du dépôt `lifero-ai-backend` ; le référentiel normatif est `lifero-ai-documentation`.

## Stack

- React 19 + TypeScript (strict) + Vite
- Tailwind CSS 4
- React Router, TanStack Query, Zustand, Axios
- React Hook Form + Zod
- Vitest + Testing Library, oxlint

## Démarrage

```bash
cp .env.example .env.local     # renseigner l'URL de l'API
npm ci
npm run dev                    # http://localhost:5173
```

L'authentification utilise Sanctum en mode SPA (cookies) : le backend doit autoriser l'origine `http://localhost:5173` (voir `SANCTUM_STATEFUL_DOMAINS` et `CORS_ALLOWED_ORIGINS` dans son `.env`).

## Commandes

```bash
npm run check    # lint + typage/build + tests (identique à la CI)
npm run lint
npm run build
npm test
```

## Structure

```text
src/
├── app/         # App, routeur, QueryClient
├── pages/       # écrans
├── services/    # client API typé (api.ts) et erreurs normalisées (apiError.ts)
├── stores/      # état global minimal (contexte actif personnel/organisation)
├── types/       # contrats TypeScript
└── test/        # configuration des tests
```

## Règles impératives

- Aucune clé IA, paiement ou secret privé dans le navigateur (les variables `VITE_*` sont publiques une fois compilées).
- Toutes les permissions sont contrôlées par l'API ; masquer un bouton ne constitue pas une sécurité.
- Les appels passent par les services typés, jamais par des appels réseau dispersés dans les composants. Les erreurs sont des `ApiError` (`code`, `message`, `details`, `requestId`).
- Gérer explicitement chargement, erreur, état vide et succès.
- Ne jamais faire confiance aux montants ou tokens calculés côté client.
- Toute modification de contrat API est coordonnée avec le backend et documentée.
- Workflow : branche depuis `develop` → PR vers `develop` → CI verte → revue. Commits `type(scope): description`.
