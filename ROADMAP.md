# ROADMAP — Arrivo

> Feuille de route — SaaS de gestion de livraisons pour TPE et artisans
> Produit : **Arrivo** (`arrivo.pro`) — dépôt `sbourbousse/Trackly`
> Dernière mise à jour : 2026-12-20
> Référence code : `main` @ `273268b`

---

## Légende

| Statut | Description |
|--------|-------------|
| 🔴 Non démarré | Tâche en attente |
| 🟡 En cours / partiel | Présent mais incomplet ou fragile |
| 🟢 Terminé | Fonctionnalité livrée sur `main` |
| ⚪ En attente | Bloqué par dépendances |

| Priorité | Description |
|----------|-------------|
| P0 | Critique — bloque la mise en production commerciale |
| P1 | Important — attendu pour un usage réel fiable |
| P2 | Optionnel — nice to have |

---

## Phase 1 : Fondations Techniques

| Fonctionnalité | Statut | Priorité | Notes |
|----------------|--------|----------|-------|
| Initialisation backend .NET 9 + Minimal APIs | 🟢 Terminé | P0 | `backend/Trackly.Backend.csproj` cible `net9.0` |
| Configuration PostgreSQL + EF Core | 🟢 Terminé | P0 | 15 migrations, seed dev |
| Isolation multi-tenant (TenantId + Global Query Filters) | 🟢 Terminé | P0 | |
| Middleware extraction TenantId | 🟢 Terminé | P0 | Header `X-Tenant-Id` ou claim JWT |
| Interface `ITenantIsolated` | 🟢 Terminé | P0 | |
| Initialisation SvelteKit Dashboard | 🟢 Terminé | P0 | |
| Configuration Docker & docker-compose | 🟢 Terminé | P0 | Postgres + backend + business + driver |
| CI GitHub Actions (build) | 🟢 Terminé | P1 | Auto sur `main` / `develop` / `testing` |
| CI backend alignée .NET 9 | 🟡 Partiel | P1 | Le workflow installe encore .NET 8 |
| Déploiements Railway / Vercel | 🟡 Partiel | P1 | Workflows manuels opérationnels |

## Phase 2 : Core Métier — Commandes et Tournées

| Fonctionnalité | Statut | Priorité | Notes |
|----------------|--------|----------|-------|
| Entités Order, Delivery, Route, Driver, Tenant, User | 🟢 Terminé | P0 | |
| CRUD Commandes | 🟢 Terminé | P0 | Création, liste, détail, stats, soft delete |
| Import CSV de commandes | 🟢 Terminé | P0 | Mapping auto, `phoneNumber`, `internalComment`, `orderDate` |
| Page authentification + inscription | 🟢 Terminé | P0 | Register multi-étapes + vérif. email |
| Page import commandes | 🟢 Terminé | P0 | |
| Liste livraisons + tournées (onglets) | 🟢 Terminé | P0 | |
| Vue détail tournée (réordonnancement, temps, géométrie) | 🟢 Terminé | P0 | |
| Dashboard KPI, timeline, graphiques interactifs | 🟢 Terminé | P1 | Filtre du tableau au clic sur un statut |
| Gestion des statuts de livraison | 🟢 Terminé | P1 | start / complete / fail |
| Gestion des livreurs | 🟢 Terminé | P0 | Liste, création, carte, quota 3 en Starter |
| Siège social + isochrones | 🟢 Terminé | P1 | Stockage tenant, calcul Stadia |
| Page paramètres (profil, siège, facturation UI) | 🟡 Partiel | P1 | Mot de passe / profil non branchés ; notifications placeholder |
| Suppression commande depuis la page détail | 🔴 Non démarré | P2 | La liste a déjà la suppression batch |

## Phase 3 : Application Livreur PWA

| Fonctionnalité | Statut | Priorité | Notes |
|----------------|--------|----------|-------|
| Application Svelte 5 PWA (manifest + service worker) | 🟢 Terminé | P0 | Nom UI : Arrivo Driver |
| Géolocalisation native | 🟢 Terminé | P0 | `watchPosition` |
| Connexion livreur | 🟡 Partiel | P0 | Saisie de l’ID livreur, pas de mot de passe |
| Liste livraisons du jour | 🟢 Terminé | P0 | |
| Validation / échec (boutons larges) | 🟢 Terminé | P0 | |
| Envoi position GPS temps réel (5 s) | 🟢 Terminé | P0 | SignalR `UpdateLocation` |
| Mode offline / démo | 🟢 Terminé | P1 | |
| Auth livreur renforcée | 🔴 Non démarré | P1 | PIN, lien magique ou compte dédié |

## Phase 4 : Tracking Client et Temps Réel

| Fonctionnalité | Statut | Priorité | Notes |
|----------------|--------|----------|-------|
| Page tracking client | 🟢 Terminé | P0 | Next.js `/tracking/[deliveryId]` |
| Carte position livreur | 🟢 Terminé | P0 | Leaflet |
| SignalR Hub typé (`TrackingHub`) | 🟢 Terminé | P0 | |
| Broadcast GPS Driver → Dashboard + Tracking | 🟢 Terminé | P0 | |
| Endpoint public de tracking | 🟢 Terminé | P0 | `GET /api/public/deliveries/{id}/tracking` |
| Notifications d’événements in-app | 🟡 Partiel | P1 | `DeliveryStatusChanged` côté hub ; UI settings absente |
| Contrainte bundle tracking < 50 kb | 🟡 Partiel | P2 | App Next.js, objectif initial Svelte non tenu |

## Phase 5 : Notifications Email / SMS

| Fonctionnalité | Statut | Priorité | Notes |
|----------------|--------|----------|-------|
| Email transactionnel Resend | 🟡 Partiel | P1 | Code de vérification d’inscription uniquement |
| Expiration du code email | 🔴 Non démarré | P1 | Mention 15 min dans le mail, non contrôlée côté API |
| Intégration SMS (Twilio/Vonage) | 🔴 Non démarré | P1 | |
| Envoi lien tracking par SMS | 🔴 Non démarré | P1 | |
| Templates personnalisables | 🔴 Non démarré | P2 | |

## Phase 6 : Billing et Quotas Freemium

| Fonctionnalité | Statut | Priorité | Notes |
|----------------|--------|----------|-------|
| Vérification quota Starter (25 livraisons/mois) | 🟢 Terminé | P0 | `BillingService` |
| Quota livreurs Starter (3) | 🟢 Terminé | P0 | |
| Affichage quota dashboard | 🟢 Terminé | P1 | `GET /api/billing/quota` |
| Harmoniser les textes de quota (20 vs 25) | 🟡 Partiel | P1 | Settings dit 20 ; landing dit 20–25 |
| Intégration Stripe Billing | 🔴 Non démarré | P0 | |
| Plans Starter / Pro opérationnels | 🟡 Partiel | P0 | Enum en BDD, aucun parcours de souscription |
| Page upgrade vers Pro | 🟡 Partiel | P0 | Bouton UI sans action |
| Webhooks Stripe | 🔴 Non démarré | P1 | |

## Phase 7 : Landing, acquisition, production

| Fonctionnalité | Statut | Priorité | Notes |
|----------------|--------|----------|-------|
| Landing Next.js + SEO + pages légales | 🟢 Terminé | P1 | Marque Arrivo, `arrivo.pro` |
| CTA inscription / démo alignés | 🟡 Partiel | P0 | Landing pointe `/signup` et `/demo` inexistants |
| Géocodage Nominatim | 🟢 Terminé | P1 | |
| Itinéraires / matrix / isochrones Stadia | 🟢 Terminé | P1 | Mapbox conservé en code, non enregistré en DI |
| Cache listes par période | 🟢 Terminé | P1 | |
| Tests E2E Playwright | 🟢 Terminé | P1 | ~54 cas ; exécution CI manuelle |
| Tests unitaires backend (xUnit) | 🔴 Non démarré | P1 | |
| Documentation API (OpenAPI / Swagger) | 🔴 Non démarré | P1 | |
| JWT obligatoire sur l’API métier | 🔴 Non démarré | P0 | Aujourd’hui le header tenant suffit |
| Types partagés C# → TS (`shared/`) | 🔴 Non démarré | P2 | Types dupliqués par frontend |
| Documentation utilisateur | 🔴 Non démarré | P2 | |

---

## Métriques de Succès MVP

- [x] Un commerçant peut créer une tournée
- [x] Un livreur peut valider des livraisons via PWA
- [x] Un client peut suivre sa livraison en temps réel
- [x] Les quotas freemium Starter sont appliqués côté API
- [ ] Un commerçant peut passer au plan Pro et payer
- [ ] Les notifications SMS fonctionnent
- [ ] L’API métier exige une authentification

---

## Backlog (idées futures)

- [ ] Indicateur de statut livreur en temps réel
- [ ] Export données (CSV)
- [ ] Historique avancé des tournées
- [ ] API publique pour intégrations
- [ ] Mode offline PWA avancé (sync différée)
- [ ] Application mobile native (iOS/Android)
- [ ] Renommage technique Trackly → Arrivo (namespaces, Docker, clés) — hors scope tant que ça risque de casser la prod

---

## Résumé

| Phase | Progression | Commentaire |
|-------|-------------|-------------|
| Fondations | 90% | CI .NET 8 à corriger |
| Core Métier | 90% | Settings et quelques finitions UI |
| PWA Livreur | 85% | Auth livreur trop faible |
| Tracking Temps Réel | 90% | SMS d’envoi du lien manquant |
| Email / SMS | 25% | Resend inscription seulement |
| Billing & Quotas | 40% | Quotas oui, Stripe non |
| Landing & Production | 70% | CTA et durcissement sécu restants |

**Progression globale : ~72%** — le produit est démontrable de bout en bout ; il n’est pas encore prêt à être vendu (paiement, SMS, sécurité API).

---

## Priorités suivantes (ordre recommandé)

1. P0 — Exiger le JWT sur l’API et SignalR
2. P0 — Corriger les CTA landing et les textes de quota
3. P0 — Stripe + upgrade Pro
4. P1 — SMS + lien tracking
5. P1 — CI .NET 9, OpenAPI, tests backend
6. P1 — Auth livreur et expiration du code email
7. P2 — Types partagés, export CSV, indicateur statut livreur
