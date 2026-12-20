---
layout: default
title: Workflow
---

# 🔄 Workflow de Développement

## Vue d'ensemble

Ce workflow garantit la qualité du code et la stabilité de la production.

```
┌──────────────────────────────────────────────────────────────┐
│                     CYCLE DE DÉVELOPPEMENT                   │
└──────────────────────────────────────────────────────────────┘

    ┌──────────────┐
    │   PROMPT     │  ← Feature demandée ou bug report
    │  UTILISATEUR │
    └──────┬───────┘
           │
           ▼
    ┌──────────────┐
    │   ANALYSE    │  ← Lire contexte, identifier fichiers
    │              │     Planifier changements
    └──────┬───────┘
           │
           ▼
    ┌──────────────┐
    │  DÉVELOPPE-  │  ← Créer branche feature/
    │    MENT      │     Implémenter, tester local
    └──────┬───────┘
           │
           ▼
    ┌──────────────┐
    │   LIVRAISON  │  ← Commit conventionnel, push
    │              │     Créer PR vers main
    └──────┬───────┘
           │
           ▼
    ┌──────────────┐
    │  VÉRIFICATION│  ← CI passe ?
    │    CI/CD     │     Build OK ?
    └──────┬───────┘
           │
      ┌────┴────┐
      │         │
      ▼         ▼
┌─────────┐  ┌──────────┐
│  ✅ OK   │  │   ❌ KO   │
│         │  │          │
│ Preview │  │ Corriger │
│ Test    │  │  code    │
└────┬────┘  └────┬─────┘
     │            │
     │            └─────────────┐
     │                          │
     ▼                          │
┌──────────┐                   │
│  MERGE   │←──────────────────┘
│ vers     │
│ main     │
└──────────┘
```

---

## 🔀 Workflow Git Détaillé

### 1. Créer une feature branch

```bash
# S'assurer d'être à jour
git checkout main
git pull origin main

# Créer la branche
git checkout -b feature/nom-feature

# Exemples :
# git checkout -b feature/map-filters
# git checkout -b fix/cors-config
# git checkout -b feat/settings-page
```

### 2. Développer

```bash
# Faire les modifications
# ...

# Vérifier les changements
git status
git diff

# Ajouter et commit
git add .
git commit -m "feat: description claire

- Détail du changement 1
- Détail du changement 2"
```

### 3. Pousser et créer la PR

```bash
# Premier push
git push -u origin feature/nom-feature

# GitHub affiche une URL pour créer la PR
# Ou créer manuellement sur github.com
```

### 4. Attendre le CI

GitHub Actions lance automatiquement `1-ci-build` :
- Build backend
- Build des 4 frontends

Les déploiements Vercel / Railway et les tests E2E se lancent **manuellement**.

### 5. Tester

Vérifier le build CI, puis tester en local ou via un déploiement manuel si besoin.

### 6. Merger

Une fois CI vert et tests OK :
```
GitHub PR → Merge pull request → Create a merge commit
```

---

## 📋 Checklist avant merge

- [ ] Code review (par soi-même ou pair)
- [ ] CI passe (tous les checks verts)
- [ ] Testé en local (et en preview si un deploy manuel a été lancé)
- [ ] Pas de conflits avec `main`
- [ ] Description de PR claire
- [ ] Screenshots si changement UI

---

## 🌳 Structure des branches

```
main (production)
│
├── develop (intégration)
│   │
│   ├── feature/map-filters ───┐
│   │                          │
│   ├── feature/settings-page ─┼─── MERGE ───┐
│   │                          │             │
│   └── fix/cors-config ───────┘             │
│                                            ▼
│   ◄────────────────────────────────── develop
│                                            │
│   ◄────────────────────────────────── testing (staging)
│                                            │
└────────────────────────────────────────────┴──────────────────► main
```

**Branches :**
- `main` : vérité du code et production
- `develop` : ancienne branche d'intégration, en retard sur `main` depuis février 2026
- `testing` : ancien environnement de test, également en retard
- `feature/*` : une branche par feature, PR vers `main`

---

## 🧪 Environnement de Testing

Pour tester une feature qui nécessite des changements backend **sans impacter develop** :

```bash
# Merger la feature dans testing (PAS develop)
git checkout testing
git pull origin testing
git merge feature/ma-feature --no-edit
git push origin testing

# Attendre le déploiement auto (2-3 min)
# Backend testing : backend-testing-xxx.up.railway.app
```

**Configuration complète** : voir [TESTING_ENVIRONMENT.md](./TESTING_ENVIRONMENT.md)

---

## 🔄 Cycle complet exemple

### Scénario : Ajouter un bouton sur la page commandes

```bash
# 1. Checkout main
git checkout main
git pull origin main

# 2. Créer branche
git checkout -b feature/order-delete-button

# 3. Développer
# ... modifications dans src/routes/orders/[id]/+page.svelte ...

# 4. Commit
git add frontend-business/src/routes/orders/[id]/+page.svelte
git commit -m "feat: add delete button to order detail page

- Add delete dialog with confirmation
- Handle cascade delete for deliveries
- Show warning when order has deliveries"

# 5. Push
git push -u origin feature/order-delete-button

# 6. Créer PR (via URL GitHub ou interface)
# GitHub → Compare & pull request
# Base: main ← Compare: feature/order-delete-button

# 7. Attendre CI (2-3 min)
# Vérifier que tous les checks sont verts

# 8. Tester preview
# Cliquer sur l'URL Vercel dans la PR
# Vérifier le bouton fonctionne

# 9. Merger
# GitHub → Merge pull request

# 10. Cleanup
git checkout main
git pull origin main
git branch -d feature/order-delete-button
```

---

## ⚠️ Anti-patterns à éviter

| ❌ Mauvais | ✅ Bon |
|-----------|--------|
| Pusher sur `main` directement | Créer une PR vers `main` |
| Merger avec CI rouge | Attendre CI vert |
| Une branche pour plusieurs features | Une branche = une feature |
| Commits sans message clair | Commits conventionnels |
| Oublier de pull avant création branche | Toujours `git pull origin main` d'abord |
