# Architecture Map - Schéma des Services et Flux SignalR

## Vue d'Ensemble
```
┌─────────────────────────────────────────────────────────────┐
│                    Arrivo - Monolithe Modulaire             │
└─────────────────────────────────────────────────────────────┘

┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐
│  Frontend    │  │  Frontend    │  │  Frontend    │  │  Frontend        │
│  Business    │  │  Driver      │  │  Tracking    │  │  Landing Page    │
│  (SvelteKit) │  │  (PWA)       │  │  (Next.js)   │  │  (Next.js, SEO)  │
└──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └────────┬─────────┘
       │                     │                     │
       │                     │                     │
       └─────────────────────┼─────────────────────┘
                             │  (Landing : site vitrine, pas d’API)
                    ┌────────▼────────┐
                    │  Backend .NET 9 │
                    │  (Minimal APIs) │
                    └────────┬────────┘
                             │
          ┌──────────────────┼──────────────────┐
          │                  │                  │
    ┌─────▼─────┐    ┌───────▼──────┐   ┌──────▼──────┐
    │ PostgreSQL │    │  SignalR Hub │   │  Intégrations│
    │ (Multi-    │    │  (Typé)      │   │  (Resend,    │
    │  Tenant)   │    │              │   │   Stadia)    │
    └────────────┘    └──────────────┘   └──────────────┘
```

## Flux SignalR - Temps Réel

### Flux GPS Driver → Clients
```
Driver App (PWA)
    │
    │ Géolocalisation native
    │
    ▼
SignalR Hub (TrackingHub)
    │
    ├──► Business Dashboard (Position livreur)
    │
    └──► Client Tracking Page (Position livreur animée)
```

### Flux Événements Livraison
```
Driver App
    │
    │ Validation livraison
    │
    ▼
Backend (Features/Orders)
    │
    ├──► SignalR Hub (Notification)
    │    │
    │    ├──► Business Dashboard (Mise à jour statut)
    │    │
    │    └──► Client Tracking (Statut livré)
    │
    └──► MediatR/Channels
         │
         └──► Features/SMS (Notification SMS)
```

## Structure Backend par Domaines

### Features/Orders
- Gestion des commandes
- Création de tournées
- Validation des livraisons
- Quotas freemium (20-25 livraisons/mois)

### Features/Tracking
- Hub SignalR pour position GPS
- Broadcast des coordonnées
- Gestion des connexions clients

### Features/SMS
- Non implémenté au 2026-12-20 (Twilio/Vonage absents du code)

### Features/Email
- Resend : envoi du code de vérification à l'inscription

### Features/Billing
- Quotas Starter implémentés (25 livraisons/mois, 3 livreurs)
- Stripe et passage Pro : non implémentés

### Features/StadiaMaps (runtime) et Features/Mapbox (code alternatif)
- Le runtime enregistre `StadiaMapsService` comme `IMapboxService`.
- **Directions** : itinéraire (géométrie + durée + distance) entre points.
- **Matrix** : matrice des durées/distances.
- **Isochrone** : polygones « accessibles en X min » depuis le siège social.
- Géocodage : Nominatim (`GET /api/geocode`).
- `MapboxService` reste dans le dépôt mais n'est pas branché en DI.
- Endpoints : `GET /api/routes/{routeId}/travel-times`, `GET /api/routes/{routeId}/route-geometry`, `GET /api/tenants/me/isochrones`.
- Carte frontend : Leaflet (tuiles Stadia ou OSM) affiche polylignes et isochrones.

## Isolation Multi-Tenant

### Middleware TenantId
```
Requête HTTP
    │
    ▼
Middleware (Extraction TenantId depuis JWT/Header)
    │
    ▼
Injection dans HttpContext
    │
    ▼
EF Core Global Query Filter (Filtre automatique par TenantId)
    │
    ▼
Base de données PostgreSQL
```

## Communication Inter-Modules

### Pattern MediatR
```
OrderService.CreateDelivery()
    │
    ▼
MediatR.Publish(new DeliveryCreatedEvent())
    │
    ├──► SMSHandler (Envoi SMS client)
    │
    └──► BillingHandler (Vérification quota)
```

### Pattern Channels (Alternative)
```
OrderService.CreateDelivery()
    │
    ▼
ChannelWriter.WriteAsync(new DeliveryEvent())
    │
    ▼
Background Service (Consommation asynchrone)
    │
    ├──► SMS Service
    └──► Analytics Service
```
