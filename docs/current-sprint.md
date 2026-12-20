# Sprint Actuel - Contexte de Session

> **Usage** : Avant de commencer une session, lire ce fichier pour comprendre où on en est.
> Mis à jour : 2026-12-20

## Objectif du Jour
Réaligner la documentation de pilotage sur l'état réel du code. Aucune modification applicative.

## Référence
- Branche de vérité : `main`
- Dernier commit applicatif : `273268b` (2026-03-01) — runtime config production
- Produit : **Arrivo** (`arrivo.pro`)
- Dépôt : `sbourbousse/Trackly`

## État Actuel du Projet
- [x] Backend .NET 9 initialisé
- [x] Frontend Business (SvelteKit) initialisé
- [x] Frontend Driver (PWA) initialisé
- [x] Frontend Tracking (Next.js) initialisé
- [x] Frontend Landing (Next.js) initialisé
- [x] Base de données PostgreSQL configurée
- [x] Isolation multi-tenant implémentée
- [x] SignalR Hub configuré
- [x] Quotas Starter implémentés
- [x] Email Resend (vérification inscription)
- [x] Cartographie Nominatim + Stadia Maps
- [ ] JWT obligatoire sur l'API métier
- [ ] Intégration Stripe configurée
- [ ] Intégration SMS (Twilio/Vonage) configurée

## Prochain Blocage Attendu
Commercialisation : paiement, SMS, et sécurisation de l'API. Les CTA landing `/signup` et `/demo` ne correspondent pas aux routes business.

## Notes de Session
- 2026-12-20 : audit complet. Les docs de février 2026 sous-estimaient fortement l'avancement (~35 % vs ~72 % réel).
- Le tracking client est en Next.js, pas en Svelte.
- Mapbox n'est plus le runtime ; Stadia Maps est enregistré comme `IMapboxService`.
- `develop` (2026-02-14) et `testing` (2026-02-19) sont en retard sur `main`.
- Une seule PR ouverte : #48 (draft, import CSV) — déjà couverte par `main`.
- Prochaine session de code recommandée : P0 sécurité + CTA + quotas, puis Stripe.
