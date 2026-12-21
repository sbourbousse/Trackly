# Arrivo v1 — règles du projet

Refonte de Trackly (le code de `../backend`, `../frontend*` est l'ancienne version, à ne pas reprendre).
Maquettes de référence : https://claude.ai/artifact/BiEn1cdMX4fA93PAmu8TYx

## Décisions produit (ne pas les défaire sans en parler)

- Un seul mot : **livraison**. Pas de « commande », pas de « créneau ». L'heure affichée est une
  estimation calculée depuis l'ordre de la tournée : « vers 9 h 50 ».
- Une livraison appartient toujours à une **tournée** : un jour, un livreur. Plusieurs tournées
  par jour (une par livreur). Pas de panier « à planifier ».
- « Qui livre ? » n'apparaît que s'il y a plus d'un livreur. Le commerçant est lui-même livreur.
- Pas de tableau de bord à chiffres, pas de frise horaire, pas d'import (plus tard).
- Le livreur n'a ni compte ni appli : un lien par tournée. Le client n'a qu'un code de suivi.

## Code

- SvelteKit 3 + Svelte 5 (runes). Imports internes par `#lib/...` **avec l'extension** :
  `#lib/server/rounds.ts`, `#lib/AddressInput.svelte`.
- Variables d'environnement déclarées dans `src/env.ts`, lues via `$app/env/private` ou `/public`.
- Formulaires : `{@attach enhanced(...)}` (`#lib/forms.ts`), pas `use:enhance`.
  Les champs libres utilisent `defaultValue`, jamais `value={...}` (sinon ils se vident au
  moindre rafraîchissement). Formulaire de modification : `enhanced(cb, { reset: false })`.
- Variables locales du template : `{const x = $derived(...)}`, pas `{@const}`.
- **Toute requête côté commerçant filtre sur `businessId` pris dans la session.**
  Ne jamais lire une tournée ou une livraison par son seul identifiant depuis `/app`.
- Après tout changement d'une tournée, appeler `roundChanged(roundId)` : heures recalculées
  et nouveaux clients prévenus si le livreur est parti.
- Jetons (connexion, session, lien livreur) stockés hachés (sha256), jamais en clair.
- Migrations : `npm run db:generate` puis `npm run db:migrate`, jamais au démarrage de l'appli.
- SMS et emails : Brevo (`notify.ts`), simulés dans la console sans `BREVO_API_KEY`. Texte passé par
  `gsmText` (1 SMS = 160 caractères ; un caractère hors alphabet GSM le réduirait à 70).
  Jamais de mention STOP : Brevo passerait le SMS en marketing. Numéros vérifiés par `mobileNumber`.
- Géocodage : Géoplateforme IGN (`data.geopf.fr/geocodage`), sans clé.
- Carte : Leaflet + Plan IGN (`data.geopf.fr/wmts`), sans clé, composant `#lib/Map.svelte`,
  sur l'écran du commerçant seulement.
- **Pas de suivi GPS du livreur** (décidé le 2026-12-21) : peu fiable depuis une page web
  (elle passe en arrière-plan pendant le GPS), encadré par la CNIL pour des salariés.
  La position connue du livreur est son dernier arrêt validé.
- Ordre des arrêts : `#lib/server/order.ts`, à vol d'oiseau, sans service externe.
- Vérifier avec `npm run check` (0 erreur, 0 avertissement), `npm test`, `npm run test:e2e`
  et `npm run build`. Toute nouvelle fonctionnalité vient avec son parcours dans `e2e/`.
- Tests Playwright : attendre `ready(page)` (attribut `data-ready` posé par le layout racine)
  avant de cliquer ; viser les éléments par leur rôle et leur texte visible, comme un utilisateur.

## À ne jamais committer

`.env`, et à la racine du dépôt `docker-compose.override.yml` (secret JWT en clair).
