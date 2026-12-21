# Arrivo v1 — état et suite

Mis à jour le 2026-12-21. À relire en début de chaque nouvelle conversation sur le projet.

## Où on en est

La v1 est dans `app/` (branche git `v1`). Elle remplace l'ancienne version (`backend/`, `frontend-*`),
qui n'est plus développée ; ses conteneurs Docker `trackly-backend` et `trackly-postgres` sont arrêtés
(pas supprimés).

Fait et testé :
- Commerçant : connexion par lien e-mail, écran « Aujourd'hui » (une tournée par livreur, carte IGN),
  ajouter / modifier / supprimer une livraison, changer de jour ou de livreur, remettre une tournée
  dans le bon ordre, envoyer la tournée au livreur, réglages (commerce, livreurs).
- Livreur : lien sans compte, « Je pars », arrêt suivant, itinéraire, appel, livré / pas livré, annuler.
- Client : SMS avec heure d'arrivée, page de suivi (sans nom ni adresse).
- SMS et e-mails branchés sur Brevo, simulés dans la console tant que la clé n'est pas dans `.env`.
- Tests : `npm test` (unitaires) et `npm run test:e2e` (11 parcours Playwright).

## Décisions prises (et pourquoi)

| Date | Décision | Raison |
| --- | --- | --- |
| 2026-12-20 | Plus de créneaux horaires : heure d'arrivée estimée d'après l'ordre de tournée | Notion inventée, sans besoin client vérifié |
| 2026-12-20 | Un seul mot, « livraison » ; pas de tableau de bord à chiffres | Interface saine, artisan pressé |
| 2026-12-20 | Plusieurs tournées par jour, une par livreur | Premiers clients avec parfois plusieurs livreurs |
| 2026-12-21 | Carte : Leaflet + Plan IGN, gratuit, sans compte | Pas de coût, suffisant |
| 2026-12-21 | SMS et e-mails : Brevo ; domaine arrivo.pro | Un seul fournisseur, SMS ~4-5 c (à vérifier) |
| 2026-12-21 | Pas de suivi GPS du livreur ; position = dernier arrêt validé | Peu fiable depuis une page web, encadré par la CNIL |

## En attente de Sylvain

- [ ] Compte Brevo : clé API dans `app/.env` (`BREVO_API_KEY`), crédits SMS.
- [ ] Brevo : domaine arrivo.pro et expéditeur `connexion@arrivo.pro` validés (enregistrements DNS chez le registraire).
- [ ] Brevo : vérifier que le nom d'expéditeur SMS « Arrivo » est accepté pour la France.
- [ ] Dire si on committe le travail sur la branche `v1` (rien n'est committé au 2026-12-21).

## Suite proposée (dans l'ordre)

1. **Committer** la v1 sur `v1` et lancer les tests à chaque push (GitHub Actions).
2. **Mise en ligne** sur arrivo.pro, en https — *choix d'hébergeur et coût à valider par Sylvain*.
3. **Premier vrai SMS et e-mail** de bout en bout, une fois Brevo et le domaine prêts.
4. **RGPD minimal** : mentions légales, politique de confidentialité, effacement automatique des
   numéros et adresses des clients après un délai à fixer.
5. **Photo comme preuve de livraison** — *choix du stockage des photos à valider une fois en ligne*.
6. **Vidéos de présentation** : scripts Playwright (enregistrement vidéo) + montage editly.
7. **Ménage de l'ancien code** (`backend/`, `frontend-*`, vieilles docs), avec Sylvain.
8. Plus tard, selon les retours des premiers commerçants : saisie de plusieurs livraisons d'un coup
   (coller une liste), modèle d'abonnement.

## Comment travailler sur ce projet

- Prévenir Sylvain **avant** tout choix de fournisseur ou toute dépense : préparer la comparaison
  avec une recommandation, ne pas trancher seul.
- Avancer seul sur le reste, tester dans le navigateur, et ajouter un parcours Playwright pour
  chaque fonctionnalité.
- Ne jamais committer `.env` ni `docker-compose.override.yml` (secret en clair, à la racine).
- Docker : pour récupérer de la place, quitter Docker Desktop (clic droit sur l'icône, « Quit »)
  et attendre qu'il soit fermé **avant** `wsl --shutdown` ; ne jamais cliquer « Reset to factory defaults ».
