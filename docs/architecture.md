---
layout: default
title: Architecture
---

# 🏗️ Architecture & CI/CD

## Vue d'ensemble

```
┌─────────────────────────────────────────────────────────────────────┐
│                         ARCHITECTURE ARRIVO                         │
└─────────────────────────────────────────────────────────────────────┘

  ┌───────────────────────────────────────────────────────────────┐
  │                         FRONTENDS                              │
  │                         (Vercel)                               │
  ├─────────────────┬──────────────────┬──────────────────────────┤
  │                 │                  │                          │
  │  🎨 Business    │  📱 Driver       │  🔍 Tracking             │
  │  SvelteKit      │  Svelte 5 Vite   │  Next.js                 │
  │                 │  PWA             │                          │
  │  Port: 5173     │  Port: 5175      │  Port: 3004              │
  │                 │                  │                          │
  └────────┬────────┴────────┬─────────┴────────────┬─────────────┘
           │                 │                      │
           │    API Calls    │      API Calls       │  Public API
           │   (Authenticated)                    │   (Read-only)
           │                 │                      │
           └─────────────────┼──────────────────────┘
                             │
                             ▼
           ┌─────────────────────────────────────┐
           │           BACKEND                    │
           │       (Railway + Docker)             │
           │                                      │
           │  ⚙️ .NET 9 API                      │
           │  📡 SignalR /hubs/tracking          │
           │  🗄️ PostgreSQL                      │
           │                                      │
           │  URL: backend-production-050e       │
           │       .up.railway.app               │
           └─────────────────────────────────────┘
```

---

## 🚀 CI/CD Workflows

### Triggers et Actions

| Événement | Workflows lancés | Cible |
|-----------|------------------|-------|
| Push sur `main` / `develop` / `testing` | `1-ci-build` (build backend + 4 frontends) | CI |
| PR vers `main` / `develop` | `1-ci-build` | CI |
| Manual (workflow_dispatch) | Deploy backend / frontends / all, E2E | Production ou preview |

### Séquence de déploiement

```
┌─────────────────────────────────────────────────────────────────┐
│                    DÉPLOIEMENT PRODUCTION                       │
└─────────────────────────────────────────────────────────────────┘

  Développeur
       │
       │ PR mergée sur main  →  CI build auto
       │ workflow_dispatch   →  deploy manuel
       ▼
  ┌─────────────────────────────────────────────────────────────┐
  │                      GITHUB ACTIONS                          │
  ├─────────────────────────────────────────────────────────────┤
  │                                                              │
  │  1. 1-ci-build (auto)                                        │
  │     └─ Build backend + 4 frontends                          │
  │                                                              │
  │  2. 4-deploy-all (manuel)                                    │
  │     ├─ Backend → GHCR + Railway                             │
  │     └─ Frontends → Vercel                                   │
  │                                                              │
  └─────────────────────────────────────────────────────────────┘
       │
       ├──────────────────────────────────────┐
       ▼                                      ▼
  ┌────────────┐                      ┌──────────────┐
  │  VERCEL    │                      │   RAILWAY    │
  │            │                      │              │
  │ 🎨 Business│                      │ ⚙️ Backend   │
  │ 📱 Driver  │                      │ 🗄️ Database │
  │ 🔍 Tracking│                      │ 📡 SignalR   │
  └────────────┘                      └──────────────┘
```

---

## 📁 Workflows GitHub Actions

### CI automatique

**Fichier** : `.github/workflows/1-ci-build.yml`

- Build backend (`dotnet build`) — le workflow installe encore le SDK .NET 8 alors que le projet cible `net9.0`
- Build des 4 frontends (`npm ci` + `npm run build`)
- Déclenché sur push `main` / `develop` / `testing` et PR vers `main` / `develop`

### Déploiements manuels

| Fichier | Rôle |
|---------|------|
| `2-deploy-backend.yml` | Image Docker GHCR + redeploy Railway |
| `3-deploy-frontends.yml` | Déploie un ou tous les frontends sur Vercel |
| `4-deploy-all.yml` | Backend + 4 frontends |

### E2E Tests (manuel)

**Fichier** : `.github/workflows/5-e2e-tests.yml`

Playwright sur business, driver et tracking. Les anciens workflows (`ci.yml`, `e2e-tests.yml`, `ghcr.yml`, etc.) sont archivés dans `.github/workflows/old/`.

---

## 🌐 Configuration des Services

### Vercel (Frontends)

| Projet | Framework | Build Command | Output |
|--------|-----------|---------------|--------|
| frontend-business | SvelteKit | `vite build` | `.svelte-kit/output` |
| frontend-driver | Svelte 5 + Vite | `vite build` | `dist/` |
| frontend-landing-page | Next.js | `next build` | `.next/` |
| frontend-tracking | Next.js | `next build` | `.next/standalone` |

**Variables d'environnement** (Repository secrets) :
- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID_BUSINESS`
- `VERCEL_PROJECT_ID_TRACKING`
- `VERCEL_PROJECT_ID_LANDING`

### Railway (Backend)

**Service** : .NET 9 Web API

**Variables d'environnement** :
- `DATABASE_URL` (PostgreSQL)
- `JWT_SECRET`
- `PORT` (8000 par défaut)
- `Cors__AllowedPatterns__0` = `https://*.vercel.app`

**Build** :
```dockerfile
FROM mcr.microsoft.com/dotnet/aspnet:9.0
COPY backend/ /app
WORKDIR /app
EXPOSE 8000
ENTRYPOINT ["dotnet", "Trackly.API.dll"]
```

---

## 🔒 CORS Configuration

Le backend accepte les origines suivantes :

```csharp
// Origines exactes (production)
https://trackly-frontend-business.vercel.app
https://trackly-frontend-tracking.vercel.app
https://trackly-frontend-driver.vercel.app

// Patterns (pour les previews)
https://*.vercel.app
```

**Configuration Railway** :
```
Cors__AllowedPatterns__0 = https://*.vercel.app
```

---

## 📊 Monitoring

### Health Checks

| Service | URL | Status |
|---------|-----|--------|
| Backend | `/health` | `{"status": "ok"}` |
| Frontend Business | `/` | Page d'accueil |

### Logs

- **Vercel** : Dashboard → Projet → Functions → Logs
- **Railway** : Dashboard → Projet → Deployments → Logs

---

## 🔄 Mise à jour d'URL Railway

Si l'URL Railway change (ex: `backend-production-050e` → `backend-production-xxxx`) :

1. **Identifier les fichiers à modifier** :
   ```bash
   grep -r "railway.app" --include="*.ts" --include="*.js"
   ```

2. **Mettre à jour** :
   - `.env.deployments`
   - `frontend-business/src/lib/api/client.ts`
   - `frontend-tracking/src/lib/config.ts`
   - `frontend-driver/src/lib/config.ts`
   - `.env.example` (x3)

3. **Redéployer** tous les frontends
