---
layout: default
title: Accueil
---

# 📚 Arrivo Development Bible

Guide complet du workflow de développement pour l'équipe Arrivo (dépôt `sbourbousse/Trackly`).

---

## 🚀 Démarrage rapide

### Les 5 règles d'or

1. **Toujours partir de `main`**
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feature/ma-feature
   ```

2. **Une branche = une feature**
   - Pas de fix dans une feature branch
   - Nommage : `feature/nom-descriptif` ou `fix/description-bug`

3. **PR obligatoire vers main**
   - Jamais de push direct
   - Toujours créer une Pull Request
   - `develop` existe encore mais n'est plus à jour

4. **Attendre le CI avant de merger**
   - Build doit être vert ✅
   - Pas de merge sur CI rouge ❌

5. **Tester avant merge**
   - Le CI vérifie que le code compile
   - Les déploiements Vercel / Railway se lancent manuellement

---

## 🗂️ Navigation

| Section | Description |
|---------|-------------|
| [🚀 Getting Started](./getting-started) | Installation, setup, premiers pas |
| [🔄 Workflow](./workflow) | Cycle de développement complet |
| [🏗️ Architecture](./architecture) | CI/CD, déploiement, infrastructure |
| [🛠️ Troubleshooting](./troubleshooting) | Problèmes courants et solutions |

---

## 📋 Architecture du projet

```
Trackly/   (dépôt)  —  produit Arrivo
├── 🎨 frontend-business/     # Interface admin (SvelteKit)
├── 📱 frontend-driver/       # App livreur PWA (Svelte 5 + Vite)
├── 🔍 frontend-tracking/     # Suivi client (Next.js)
├── 🌐 frontend-landing-page/ # Site vitrine (Next.js)
├── ⚙️ backend/               # API .NET 9 + SignalR
├── 🐳 docker-compose.yml     # Stack local
└── 📁 docs/                  # Cette documentation
```

### URLs de production

| Service | URL |
|---------|-----|
| Produit / landing | `https://arrivo.pro` |
| Backend API | `https://backend-production-050e.up.railway.app` |
| Frontend Business | `https://trackly-frontend-business.vercel.app` |
| Frontend Driver | `https://trackly-frontend-driver.vercel.app` |
| Frontend Tracking | `https://trackly-frontend-tracking.vercel.app` |
| Landing Vercel | `https://trackly-frontend-landing-page.vercel.app` |

---

## ⏱️ Workflow en 7 étapes

```
┌─────────────────────────────────────────────────────────────┐
│  1. RECEVOIR LE PROMPT                                      │
│     └─ Comprendre le besoin, analyser le contexte          │
├─────────────────────────────────────────────────────────────┤
│  2. ANALYSER                                                │
│     └─ Identifier fichiers concernés, planifier changes    │
├─────────────────────────────────────────────────────────────┤
│  3. DÉVELOPPER                                              │
│     └─ Créer branche feature/, implémenter, tester local   │
├─────────────────────────────────────────────────────────────┤
│  4. LIVRER                                                  │
│     └─ Commit conventionnel, push, créer PR                │
├─────────────────────────────────────────────────────────────┤
│  5. ATTENDRE LE CI                                          │
│     └─ Vérifier que tous les checks passent                │
├─────────────────────────────────────────────────────────────┤
│  6. TESTER EN PREVIEW                                       │
│     └─ Vérifier URL Vercel, tester la feature              │
├─────────────────────────────────────────────────────────────┤
│  7. MERGER                                                  │
│     └─ Merge vers main, supprimer branche                  │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔗 Liens rapides

- [📁 Repository GitHub](https://github.com/sbourbousse/Trackly)
- [🚀 Dashboard Vercel](https://vercel.com/sbourbousses-projects)
- [🚂 Dashboard Railway](https://railway.app/dashboard)
- [📝 Roadmap du projet](./roadmap)

---

*Dernière mise à jour : {{ site.time | date: "%d %B %Y" }}*
