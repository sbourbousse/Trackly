# Arrivo — v1

Le commerçant note ses livraisons du jour, son livreur les fait dans l'ordre depuis un lien
reçu par SMS, et chaque client reçoit son heure d'arrivée puis la suit sur une page publique.

## Démarrer

Prérequis : Node 22 ou plus, Docker.

```sh
cp .env.example .env
npm install
npm run db:start     # Postgres dans le conteneur arrivo-db, port 5433
npm run db:migrate   # crée les tables
npm run db:seed      # boulangerie de démo, deux tournées ; affiche un lien de connexion
npm run dev          # http://localhost:5173
```

Sans clé Brevo (`BREVO_API_KEY`), les e-mails de connexion et les SMS s'affichent dans la console du serveur.

## Les trois espaces

| Qui | Où | Accès |
| --- | --- | --- |
| Commerçant | `/app` (Aujourd'hui, Ajouter, Réglages) | lien de connexion par e-mail |
| Livreur | `/l/<jeton>` | lien de la tournée, reçu par SMS ; sans compte |
| Client | `/s/<code>` | lien de suivi, reçu par SMS ; sans nom ni adresse affichés |

## Scripts

| Script | Rôle |
| --- | --- |
| `npm run check` | types et règles Svelte |
| `npm test` | tests unitaires (Vitest) : calcul de l'ordre, des heures, format des SMS |
| `npm run test:e2e` | parcours complets dans Chrome (Playwright), sur la base `arrivo_test` |
| `npm run build` puis `npm start` | version de production (adapter-node) |
| `npm run db:generate` | nouvelle migration après un changement de `schema.ts` |
| `npm run db:studio` | explorer la base |
| `npm run db:stop` | arrêter Postgres |

## Tests automatisés

- **Unitaires** (`src/**/*.test.ts`, Vitest) : fonctions sans base ni navigateur.
- **Parcours** (`e2e/`, Playwright) : inscription, ajout, modification, ordre, tournée du livreur,
  suivi client, isolation entre commerçants. Ils lancent leur propre serveur sur le port 5174 et
  une base `arrivo_test` (créée et vidée à chaque lancement), sans envoyer de SMS ni d'e-mail.
  Les services de l'IGN (adresses, carte) sont remplacés par des réponses fixes.
  Il faut que Postgres tourne (`npm run db:start`). Navigateur : Chrome installé sur la machine
  (`PW_CHANNEL=msedge` pour Edge). Rapport : `npx playwright show-report test-results/rapport`.
- Chaque commerce de test est créé directement en base (`e2e/support/fixtures.ts`) : les tests
  ne dépendent pas les uns des autres et tournent en parallèle.
