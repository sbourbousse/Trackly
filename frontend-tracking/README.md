# Arrivo - Frontend Tracking (Client)

Application cliente pour le suivi des livraisons en temps réel.

## Caractéristiques

- **Next.js 15** avec App Router
- **Tailwind CSS** + **Framer Motion** pour les animations
- **React Leaflet** pour l'affichage de la carte
- Rafraîchissement automatique toutes les 30 secondes
- Optimisé pour mobile
- Design Arrivo

## Actions rapides

- **Appeler le livreur** : Lien tel: direct
- **Contacter le commerçant** : Lien mailto: ou WhatsApp

## Développement

```bash
npm install
npm run dev
```

L'application sera accessible sur http://localhost:3004

## API Backend

L'application consomme l'API backend Arrivo :
- `GET /api/public/deliveries/{id}/tracking` - Détail public de suivi
- Hub SignalR `/hubs/tracking` - position et statut en temps réel

## URL de suivi

Format de l'URL locale : `http://localhost:3004/tracking/{deliveryId}`

L'envoi automatique du lien par SMS n'est pas encore implémenté.

## Design System

Les couleurs utilisent les design tokens partagés avec les autres applications Trackly :
- **Stone** : Neutres (50 à 950)
- **Teal** : Primaire (50 à 950)
