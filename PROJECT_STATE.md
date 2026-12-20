# PROJECT_STATE — Arrivo

> État actuel du projet — SaaS de gestion de livraisons pour TPE et artisans
> Produit : **Arrivo** (`arrivo.pro`) — dépôt GitHub `sbourbousse/Trackly`
> Mis à jour : 2026-12-20
> Référence code : `main` @ `273268b` (dernier commit applicatif : 2026-03-01)

---

## Objectif courant

Consolider le MVP déjà livré (cœur métier, PWA livreur, tracking temps réel, landing) puis finaliser la commercialisation : sécurité API, paiement Stripe, SMS, et alignement des parcours d’inscription.

Le code n’a plus bougé sur `main` depuis le 1er mars 2026. Cet état des lieux décrit le dépôt tel qu’il est au 20 décembre 2026.

---

## Status Global

```
[██████████████████░░░░░░░░] 72% — MVP fonctionnel, commercialisation incomplète
```

| Domaine | Status | Notes |
|---------|--------|-------|
| Backend .NET 9 | 🟢 Stable | Minimal APIs, EF Core, PostgreSQL, 15 migrations |
| Multi-tenant | 🟢 Stable | `TenantId` + Global Query Filters + middleware |
| Auth commerçant | 🟡 Partiel | Register + vérif. email Resend + JWT ; API encore appelable via `X-Tenant-Id` seul |
| Frontend Business | 🟢 Stable | SvelteKit, commandes, tournées, cartes, dashboard, settings |
| Frontend Driver PWA | 🟢 Stable | Login par ID livreur, GPS, SignalR, validation |
| Frontend Tracking | 🟢 Stable | Next.js (pas Svelte), carte Leaflet + SignalR |
| Landing page | 🟢 Stable | Next.js, SEO, CGU / confidentialité / mentions, marque Arrivo |
| SignalR temps réel | 🟢 Stable | Hub `/hubs/tracking` branché business, driver, tracking |
| Cartographie | 🟢 Stable | Nominatim + Stadia Maps (routing, matrix, isochrones) ; Mapbox présent mais non branché |
| Quotas freemium | 🟡 Partiel | Starter : 25 livraisons/mois + 3 livreurs ; pas de Stripe ni passage Pro |
| Email | 🟡 Partiel | Resend pour le code d’inscription uniquement |
| SMS | 🔴 Non démarré | Aucun Twilio / Vonage |
| Billing Stripe | 🔴 Non démarré | UI « Passer à Pro » sans action |
| Tests | 🟡 Partiel | Playwright E2E (~54 cas) ; pas de tests unitaires backend |
| CI/CD | 🟡 Partiel | Build auto ; déploiements Railway / Vercel manuels ; CI backend encore en .NET 8 |
| Documentation | 🟡 En cours | Docs de pilotage réalignées le 2026-12-20 ; docs techniques encore hétérogènes |

---

## Accomplissements constatés sur `main`

- [x] Monorepo Turborepo : backend + 4 frontends + e2e
- [x] Multi-tenant, CRUD commandes / livraisons / tournées / livreurs
- [x] Import CSV (y compris `phoneNumber` et `internalComment`)
- [x] Soft delete commandes et livraisons, suppression batch
- [x] Dashboard KPI, graphiques, filtres de période, cache SWR
- [x] Cartes Leaflet, filtres, traces d’itinéraire, isochrones siège
- [x] Auth inscription / vérification email / login JWT
- [x] PWA livreur : GPS toutes les 5 s, validation / échec de livraison
- [x] Tracking client public temps réel
- [x] Mode démo / offline (business + driver) et dataset Montpellier
- [x] Quotas Starter appliqués à la création de livraisons et de livreurs
- [x] Landing Arrivo + pages légales + domaine `arrivo.pro`
- [x] Renommage UI Trackly → Arrivo (identité technique Trackly conservée)
- [x] Workflows GitHub Actions simplifiés (CI auto, deploy manuel)

---

## En cours / Blockers

| Item | Statut | Blocker | Action requise |
|------|--------|---------|----------------|
| Sécurité API | 🟡 Partiel | JWT optionnel dès que `X-Tenant-Id` est fourni | Exiger l’authentification sur les endpoints métier |
| Auth livreur | 🟡 Partiel | Connexion par ID livreur, sans mot de passe | Définir un vrai parcours d’auth livreur |
| Passage Starter → Pro | 🔴 Absent | Pas de Stripe, pas d’endpoint de changement de plan | Intégrer Stripe Billing + webhooks |
| SMS + lien tracking | 🔴 Absent | Pas de fournisseur SMS | Intégrer Twilio/Vonage et l’envoi du lien |
| CTA landing | 🟡 Désaligné | `/signup` et `/demo` n’existent pas côté business | Pointer vers `/login` (mode inscription) et le mode démo |
| Quota affiché | 🟡 Incohérent | Backend = 25 ; settings = 20 ; landing = 20–25 | Harmoniser les textes sur 25 |
| CI backend | 🟡 Écart | Workflow `1-ci-build.yml` installe .NET 8 alors que le projet cible `net9.0` | Aligner le SDK CI sur .NET 9 |
| Paramètres compte | 🟡 Partiel | Changement mot de passe / profil en TODO UI | Brancher les API correspondantes |
| Notifications | 🔴 Placeholder | Message « prochainement » dans settings | Spécifier puis implémenter |

---

## Prochaines actions prioritaires

1. **Sécurité** — Rendre le JWT obligatoire sur l’API métier et le hub SignalR
2. **Produit** — Aligner landing (`/signup`, `/demo`) et textes de quota (25)
3. **Billing** — Stripe, plans Starter/Pro, webhooks, page upgrade
4. **SMS** — Envoi du lien de tracking au client
5. **CI** — Builder le backend avec .NET 9 ; exécuter les tests E2E de façon fiable
6. **Qualité** — Tests unitaires backend, OpenAPI, expiration du code email
7. **Docs / infra** — Nettoyer les branches obsolètes ; documenter les URLs de production Arrivo

---

## Ressources

- **Repository** : `https://github.com/sbourbousse/Trackly`
- **Produit** : Arrivo — `https://arrivo.pro`
- **Backend local** : `http://localhost:5257`
- **Dashboard local** : `http://localhost:5173`
- **Driver local** : `http://localhost:5175`
- **Tracking local** : `http://localhost:3004`
- **Landing locale** : `http://localhost:3000`
- **Backend production (Railway)** : `https://backend-production-050e.up.railway.app`
- **Landing Vercel (homepage GitHub)** : `https://trackly-frontend-landing-page.vercel.app`

Les sous-domaines `trackly.app` encore cités dans d’anciennes docs ne correspondent plus au nom de produit.

---

## Notes de session

> **2026-12-20** — Audit complet du dépôt
>
> Les fichiers `PROJECT_STATE.md`, `ROADMAP.md` et `todo.md` dataient de février 2026 et décrivaient un MVP à ~35 %. Le code sur `main` contient déjà le cœur métier, les 4 interfaces, SignalR, Stadia Maps, Resend, les quotas Starter et la landing Arrivo.
>
> Écarts structurants à retenir :
> - le tracking client est en **Next.js**, pas en Svelte ultra-léger ;
> - la cartographie runtime est **Nominatim + Stadia**, pas Google Maps ni Mapbox ;
> - le nom produit est **Arrivo**, le nom technique reste **Trackly** (namespaces, Docker, clés localStorage, dépôt) ;
> - Stripe, SMS, rôles, OpenAPI et tests xUnit ne sont pas implémentés ;
> - `develop` et `testing` sont en retard sur `main` ; le travail récent a été intégré directement sur `main`.
>
> Stack réelle :
> - Backend : .NET 9 + Minimal APIs + EF Core + PostgreSQL + SignalR + Resend
> - Frontend Business : SvelteKit + Svelte 5 Runes
> - Frontend Driver : Svelte 5 + Vite (PWA)
> - Frontend Tracking : Next.js 15 + Leaflet + SignalR
> - Frontend Landing : Next.js 14
> - Cartographie : Leaflet + tuiles Stadia / OSM, géocodage Nominatim
> - Hébergement : Railway (API) + Vercel (frontends)

---

## Tags / Versions

- **Version actuelle** : `v0.7.0-dev` (MVP fonctionnel, commercialisation incomplète)
- **Milestone** : MVP opérationnel → prêt à vendre
- **Dernier commit `main`** : `273268b` — 2026-03-01
- **Audit documentaire** : 2026-12-20

---

## Fichiers de référence

- `ROADMAP.md` — Feuille de route priorisée
- `todo.md` — Tâches atomiques restantes
- `project-roadmap.md` — Vision long terme
- `docs/product-status.md` — Statut produit
- `docs/current-sprint.md` — Contexte de session
- `docs/decision-log.md` — Journal des décisions techniques
- `docs/project-log.md` — Log complet du projet
- `DEVELOPMENT_BIBLE.md` — Workflow de développement

---

*Ce fichier doit être mis à jour à la fin de chaque session de travail.*
