# Statut Produit - Arrivo

Date: 2026-12-20
Sources: audit du code `main` (`273268b`), `PROJECT_STATE.md`, `ROADMAP.md`, `todo.md`

Produit : **Arrivo** (`arrivo.pro`). Dépôt : `sbourbousse/Trackly`.
Dernière activité code sur `main` : 2026-03-01.

## Fonctionnalités faites

### Backend
- API Minimal .NET 9 (auth, orders, deliveries, routes, drivers, tenants, billing quota, geocode)
- Multi-tenancy (TenantId + Global Query Filters + middleware)
- PostgreSQL + EF Core + 15 migrations + seed dev
- Auth commerçant : inscription, vérification email Resend, login JWT
- Quota Starter : 25 livraisons/mois et 3 livreurs
- SignalR TrackingHub (groupes, GPS, statuts)
- Géocodage Nominatim ; routing / matrix / isochrones Stadia Maps
- Endpoint public de tracking client

### Frontend Business
- SvelteKit + Svelte 5 + Tailwind
- Login / inscription multi-étapes
- Dashboard, commandes, import CSV, livraisons, tournées, livreurs, cartes, settings
- SignalR, mode démo / offline, dataset Montpellier
- Filtres de période, graphiques interactifs, cache SWR

### Frontend Driver
- PWA (manifest + service worker)
- Login par ID livreur, liste, détail, validation / échec
- GPS + envoi SignalR toutes les 5 s
- Mode offline / démo

### Frontend Tracking
- Next.js, page `/tracking/[deliveryId]`
- API publique + SignalR + carte Leaflet

### Landing
- Next.js, SEO, CGU / confidentialité / mentions
- Marque Arrivo et domaine `arrivo.pro`

### Qualité / infra
- Playwright E2E (~54 cas) sur business, driver, tracking
- CI build GitHub Actions ; déploiements Railway / Vercel manuels

## Fonctionnalités à faire

### Sécurité
- JWT obligatoire sur l'API métier (aujourd'hui `X-Tenant-Id` suffit)
- Auth livreur au-delà de l'ID
- Expiration du code email

### Billing & SMS
- Stripe Billing, webhooks, upgrade Pro
- SMS + envoi du lien de tracking

### Produit
- Aligner CTA landing `/signup` et `/demo`
- Harmoniser quota affiché (20 vs 25)
- Brancher mot de passe / profil dans settings
- Notifications settings

### Qualité
- CI backend .NET 9
- Tests xUnit
- OpenAPI
- Types partagés `shared/`

## Dettes techniques

- Identité technique encore Trackly (namespaces, Docker, localStorage) alors que le produit est Arrivo
- `MapboxService` présent mais non enregistré ; runtime = Stadia
- CI `1-ci-build.yml` installe .NET 8 pour un projet `net9.0`
- Endpoints debug / bootstrap tenant à revoir hors développement
- `docs/architecture.md` et plusieurs README frontend encore en retard (Trackly, Svelte tracking, Google Maps)
- Branches distantes obsolètes à nettoyer ; `develop` et `testing` en retard sur `main`
