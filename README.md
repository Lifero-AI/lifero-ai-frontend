# Lifero AI — Frontend Web

Application web React + TypeScript de Lifero AI : interface Jarvis, espaces personnels/organisations, portefeuille, abonnements et console développeur.

## Stack

- React + TypeScript + Vite
- React Router
- TanStack Query
- Zustand
- Axios
- React Hook Form + Zod

## Règles impératives

- Aucune clé IA, paiement ou secret privé dans le navigateur.
- Toutes les permissions sont contrôlées par l'API ; masquer un bouton ne constitue pas une sécurité.
- Les appels passent par les services typés, pas par des appels réseau dispersés dans les composants.
- Gérer explicitement chargement, erreur, état vide et succès.
- Ne jamais faire confiance aux montants ou tokens calculés côté client.
- Toute modification de contrat API doit être coordonnée avec le backend et documentée.

## Configuration

Copier `.env.example` vers `.env.local` et renseigner l'URL de l'API locale. Les variables `VITE_*` sont publiques une fois compilées.
