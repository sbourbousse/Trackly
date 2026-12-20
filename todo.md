# Todo.md - Liste de Tâches Atomiques

> **Best Practice** : Ne jamais donner une tâche floue. Découper en micro-étapes.
>
> **Workflow** :
> 1. Phase de Planning : L'IA met à jour ce fichier à partir d'une demande en langage naturel
> 2. Phase d'Exécution : "Implémente la prochaine tâche du todo.md"
> 3. Phase de Synchro : À la fin, cocher la case et résumer dans `docs/project-log.md`
>
> Réaligné le **2026-12-20** sur le code de `main` (`273268b`). Produit : **Arrivo**.

## Backend .NET 9

### Infrastructure
- [x] Initialiser projet .NET 9 ASP.NET Core (Minimal APIs)
- [x] Configurer PostgreSQL avec EF Core
- [x] Créer interface `ITenantIsolated` avec propriété `TenantId`
- [x] Implémenter Global Query Filters sur `TenantId` dans DbContext
- [x] Créer middleware pour extraction `TenantId` depuis JWT/Header
- [x] Injecter `TenantId` dans HttpContext pour utilisation dans services
- [x] Créer migrations EF Core (15 migrations au 2026-03-01)
- [x] Ajouter seed de données (dev)
- [ ] Aligner le workflow CI `1-ci-build.yml` sur le SDK .NET 9
- [ ] Exiger le JWT (`RequireAuthorization`) sur les endpoints métier
- [ ] Exiger un tenant authentifié à la connexion SignalR
- [ ] Ajouter OpenAPI / Swagger
- [ ] Ajouter un projet de tests xUnit

### Domaines
- [x] Créer entité `Tenant` (Id, Name, SubscriptionPlan, CreatedAt, siège)
- [x] Créer entité `Order` (`ITenantIsolated`, téléphone, commentaire, dates, soft delete)
- [x] Créer entité `Delivery` (`ITenantIsolated`, statuts, séquence, tournée)
- [x] Créer entité `Route` (tournée, géométrie, `PlannedStartAt`)
- [x] Créer entité `Driver`
- [x] Créer entité `TracklyUser` (auth + vérification email)
- [x] Créer entité `TenantIsochrone`
- [x] Créer DbContext avec Global Query Filters

### API Endpoints
- [x] Auth : `POST /api/auth/register`, `/verify-email`, `/login`
- [x] CRUD / import / stats / suppression commandes
- [x] CRUD / batch / start / complete / fail / tracking livraisons
- [x] CRUD tournées, réordonnancement, travel-times, route-geometry
- [x] CRUD livreurs + résolution tenant publique
- [x] Siège, isochrones, config tuiles
- [x] `GET /api/billing/quota`
- [x] `GET /api/geocode`
- [x] `GET /api/public/deliveries/{id}/tracking`
- [ ] Endpoints de mise à jour profil / mot de passe
- [ ] Endpoint de changement de plan (après Stripe)
- [ ] Contrôler l’expiration du code de vérification email

### SignalR
- [x] Créer interface `ITrackingClient`
- [x] Créer Hub `TrackingHub : Hub<ITrackingClient>`
- [x] Implémenter `UpdateLocation(latitude, longitude)`
- [x] Configurer CORS pour SignalR
- [x] Broadcast position GPS (groupe livraison)
- [x] Broadcast changement de statut

### Intégrations
- [x] Service `BillingService` + quota Starter 25 livraisons/mois et 3 livreurs
- [x] Email Resend pour le code d’inscription
- [x] Géocodage Nominatim
- [x] Routing / matrix / isochrones Stadia Maps
- [ ] Configurer Stripe Billing (clés API, webhooks)
- [ ] Permettre le passage Starter → Pro après paiement
- [ ] Configurer Twilio/Vonage pour SMS
- [ ] Créer service `SmsService` et envoyer le lien de tracking

## Frontend Business (SvelteKit)

### Setup
- [x] Initialiser projet SvelteKit
- [x] Configurer Svelte 5 avec Runes
- [x] Tailwind / thème stone + teal
- [x] Client HTTP API
- [x] Client SignalR
- [x] Mode démo / offline + dataset Montpellier

### Pages
- [x] `/login` (connexion + inscription + vérification email + siège)
- [x] `/dashboard`
- [x] `/orders`, `/orders/new`, `/orders/[id]`, `/orders/import`, `/orders/map`
- [x] `/deliveries` (onglets livraisons / tournées)
- [x] `/deliveries/new`, `/deliveries/[id]`, `/deliveries/map`
- [x] `/deliveries/routes/[routeId]`
- [x] `/drivers`, `/drivers/new`, `/drivers/map`
- [x] `/map`
- [x] `/settings` (profil, siège, facturation UI)
- [ ] Brancher changement de mot de passe et mise à jour profil
- [ ] Page / flux upgrade Pro (après Stripe)
- [ ] Paramètres de notification
- [ ] Bouton supprimer sur `/orders/[id]` (la liste a déjà le batch)
- [ ] Route `/signup` ou redirection depuis la landing
- [ ] Route `/demo` ou redirection vers le mode démo existant

### État Global
- [x] `stores/auth.svelte.ts`
- [x] `stores/orders.svelte.ts`
- [x] `stores/deliveries.svelte.ts`
- [x] Cache période `queryCache.svelte.ts`

## Frontend Driver (PWA)

### Setup
- [x] Projet Svelte 5 PWA
- [x] `manifest.webmanifest`
- [x] Service worker
- [x] Permission géolocalisation
- [x] Client SignalR
- [x] Mode offline / démo

### Pages
- [x] Login par ID livreur
- [x] Liste des livraisons
- [x] Détail + validation / échec (boutons larges)

### Géolocalisation
- [x] Service `gps.svelte.ts`
- [x] Envoi GPS au Hub toutes les 5 secondes
- [ ] Auth livreur renforcée (aujourd’hui : ID seul)

## Frontend Tracking

- [x] Projet Next.js (App Router) — le cadrage initial parlait de Svelte
- [x] Page `/tracking/[deliveryId]`
- [x] Client SignalR
- [x] Carte + position livreur
- [x] Statut de livraison
- [ ] Vérifier le poids réel du bundle vs objectif historique < 50 kb

## Frontend Landing

- [x] Landing Next.js Arrivo + SEO
- [x] Pages CGU, confidentialité, mentions légales
- [x] Domaine `arrivo.pro` dans les contenus
- [ ] Pointer `signupUrl` vers le vrai parcours d’inscription (`/login`)
- [ ] Pointer `demoUrl` vers le mode démo business
- [ ] Harmoniser le quota Starter affiché (25 livraisons/mois)

## Shared Types

- [ ] Configurer NSwag ou TypeGen
- [ ] Générer types TypeScript depuis DTOs C#
- [ ] Exporter types dans `shared/`
- [ ] Importer types dans tous les frontends

---

## Tâches restantes prioritaires (product owner)

À traiter dans cet ordre, sauf urgence de production.

### P0 — Sécurité et parcours d’acquisition
- [ ] Rendre le JWT obligatoire sur l’API métier (le header `X-Tenant-Id` ne doit plus suffire)
- [ ] Aligner les CTA landing `/signup` et `/demo` avec les routes business réelles
- [ ] Harmoniser tous les textes de quota Starter sur **25 livraisons/mois**

### P0 — Commercialisation
- [ ] Intégrer Stripe Billing (Checkout + webhooks)
- [ ] Activer le bouton « Passer à Pro » et le changement de plan en base
- [ ] Bloquer / débloquer les quotas selon le plan payé

### P1 — Communication client
- [ ] Intégrer un fournisseur SMS
- [ ] Envoyer le lien de tracking au client
- [ ] Faire expirer le code email d’inscription

### P1 — Qualité
- [ ] CI backend en .NET 9
- [ ] Tests unitaires backend sur quotas, tenant et auth
- [ ] OpenAPI

### P2 — Finitions
- [ ] Suppression d’une commande depuis la page détail
- [ ] Indicateur de statut livreur
- [ ] Types partagés `shared/`

---

## Tâches manuelles de février 2026 — état au 2026-12-20

Ces items figuraient comme « à développer ». Vérification faite sur `main` :

- [x] Alléger les en-têtes de tableaux (actions retirées des headers, navigation sidebar)
- [x] Corriger les libellés relatifs des tooltips (`getRelativeDateLabel` : Hier / Demain cohérents)
- [x] Corriger la plage « Aujourd’hui » (filtre timezone, PR #83)
- [x] Filtres de date CreatedAt / OrderDate sur commandes et livraisons
- [x] Graphique interactif : clic sur un statut filtre le tableau
- [x] Import CSV : `phoneNumber` et `internalComment`
- [x] Dataset démo Montpellier

---

## Tâches Complétées (historique)

- 2026-01-26 | Frontend Business | Projet SvelteKit minimal + layout base.
- SignalR backend (TrackingHub, ITrackingClient, UpdateLocation, CORS).
- Frontend Driver : PWA, pages Login/Deliveries/Detail, client SignalR, service GPS.
- Frontend Business : filtre par date, graphiques, champs Order OrderDate / PhoneNumber / InternalComment.
- 2026-02 | Tracking Next.js temps réel, E2E Playwright, mode démo, dataset Montpellier.
- 2026-02 | Cartes, filtres, settings, siège, isochrones, migration Stadia Maps, géométrie de tournée.
- 2026-02-28 | Renommage UI Arrivo, landing légale, vérification email Resend, quotas dashboard.
- 2026-03-01 | Runtime config production.
- 2026-12-20 | Réalignement documentaire sur l’état réel du code.
