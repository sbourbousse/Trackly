# Project Roadmap - Vision Long Terme (Étapes MVP)

Produit : **Arrivo** (`arrivo.pro`). Dépôt : `sbourbousse/Trackly`.
Réaligné le 2026-12-20 sur le code de `main`.

## Phase 1 : MVP Core (Fondations)
**Objectif** : Avoir une base fonctionnelle pour gérer des livraisons simples.

### Backend
- [x] Initialisation projet .NET 9 avec Minimal APIs
- [x] Configuration PostgreSQL avec EF Core
- [x] Implémentation isolation multi-tenant (TenantId + Global Query Filters)
- [x] Création entités de base (Order, Delivery, Route, Driver, Tenant, User)
- [x] Middleware extraction TenantId
- [x] Interface `ITenantIsolated` et implémentation

### Frontend Business (Dashboard)
- [x] Initialisation SvelteKit
- [x] Configuration Svelte 5 Runes
- [x] Page d'authentification et d'inscription
- [x] Page import de commandes (CSV/manuel)
- [x] Liste des tournées
- [x] Vue détail d'une tournée

### Frontend Driver (PWA)
- [x] Initialisation Svelte 5 PWA
- [x] Configuration géolocalisation native
- [x] Page de connexion (ID livreur)
- [x] Liste des livraisons du jour
- [x] Interface validation livraison (boutons larges)
- [x] Envoi position GPS en temps réel

### Frontend Tracking
- [x] Page de tracking client (Next.js, App Router)
- [x] Affichage carte avec position livreur
- [x] Client SignalR pour mise à jour temps réel
- [x] Statut de livraison

### Landing
- [x] Site vitrine Next.js, SEO, pages légales, marque Arrivo

## Phase 2 : Temps Réel et Notifications
**Objectif** : Communication temps réel entre tous les acteurs.

- [x] SignalR Hub fortement typé (TrackingHub)
- [x] Broadcast position GPS Driver → Dashboard + Tracking
- [x] Notifications d'événements côté hub (`DeliveryStatusChanged`)
- [x] Email Resend pour la vérification d'inscription
- [ ] Intégration SMS (Twilio/Vonage)
- [ ] Envoi lien tracking par SMS

## Phase 3 : Billing et Quotas
**Objectif** : Gérer le modèle freemium.

- [ ] Intégration Stripe Billing
- [ ] Création plans (Starter gratuit, Pro payant) — enum présent, parcours paiement absent
- [x] Vérification quota Starter (25 livraisons/mois, 3 livreurs)
- [x] Blocage création livraison si quota dépassé
- [ ] Page upgrade vers Pro (bouton UI sans action)
- [ ] Webhooks Stripe pour synchronisation

## Phase 4 : Optimisations et UX
**Objectif** : Améliorer l'expérience utilisateur.

- [x] Calcul d'itinéraires (Stadia Maps, pas Google Maps)
- [x] Géocodage automatique des adresses (Nominatim)
- [x] Interface Driver optimisée usage extérieur (contraste, taille)
- [ ] Performance tracking page (< 50kb) — app Next.js, objectif initial non mesuré
- [ ] Tests unitaires backend (xUnit)
- [x] Tests E2E frontend (Playwright)

## Phase 5 : Analytics et Reporting
**Objectif** : Donner de la visibilité aux commerçants.

- [x] Dashboard statistiques (livraisons, graphiques, quota)
- [ ] Export données (CSV)
- [x] Historique / liste des tournées
- [x] Graphiques de performance (commandes / livraisons par période)

## Phase 6 : Scalabilité et Production
**Objectif** : Préparer la mise en production commerciale.

- [x] Configuration CI/CD (build auto, deploy manuel)
- [x] Déploiement backend (Railway)
- [x] Déploiement frontends (Vercel)
- [ ] Monitoring et logging (Serilog)
- [ ] Backup base de données documenté
- [ ] Documentation API (Swagger / OpenAPI)
- [ ] Documentation utilisateur
- [ ] JWT obligatoire sur l'API métier

## Métriques de Succès MVP
- ✅ Un commerçant peut créer une tournée
- ✅ Un livreur peut valider des livraisons via PWA
- ✅ Un client peut suivre sa livraison en temps réel
- ✅ Les quotas freemium Starter sont respectés côté API
- ⬜ Les notifications SMS fonctionnent
- ⬜ Le paiement Pro est opérationnel
