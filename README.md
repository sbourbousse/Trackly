# Arrivo

SaaS de gestion de livraisons pour TPE et artisans.

- **Produit** : [Arrivo](https://arrivo.pro)
- **Dépôt** : [sbourbousse/Trackly](https://github.com/sbourbousse/Trackly)
- **État au 20 décembre 2026** : MVP fonctionnel (cœur métier, PWA livreur, tracking temps réel, landing). Paiement Stripe, SMS et durcissement de l’auth API restent à faire.

Le nom technique historique **Trackly** est encore présent dans le code (namespaces, Docker, clés de stockage). L’interface utilisateur et les emails utilisent **Arrivo**.

## Applications

| Dossier | Rôle | Stack | Port local |
|---------|------|-------|------------|
| `backend/` | API + SignalR | .NET 9, EF Core, PostgreSQL | 5257 |
| `frontend-business/` | Back-office commerçant | SvelteKit, Svelte 5 | 5173 |
| `frontend-driver/` | App livreur PWA | Svelte 5, Vite | 5175 |
| `frontend-tracking/` | Suivi client | Next.js 15 | 3004 |
| `frontend-landing-page/` | Site vitrine | Next.js 14 | 3000 |

## Démarrage rapide

Prérequis : Node.js 20+, .NET 9, PostgreSQL (ou Docker).

```bash
# Base + API + quelques frontends
docker-compose up -d

# Ou en local
cd backend && dotnet run
cd frontend-business && npm install && npm run dev
cd frontend-driver && npm install && npm run dev
cd frontend-tracking && npm install && npm run dev
cd frontend-landing-page && npm install && npm run dev
```

Variables utiles : voir les `.env.example` de chaque frontend. L’API locale écoute `http://localhost:5257`, le hub SignalR ` /hubs/tracking`.

## Documentation de pilotage

- [`PROJECT_STATE.md`](PROJECT_STATE.md) — état réel du projet
- [`ROADMAP.md`](ROADMAP.md) — feuille de route priorisée
- [`todo.md`](todo.md) — tâches atomiques
- [`DEVELOPMENT_BIBLE.md`](DEVELOPMENT_BIBLE.md) — workflow
- [`docs/`](docs/) — documentation métier et technique

## CI/CD

- Build automatique : `.github/workflows/1-ci-build.yml`
- Déploiements manuels : backend Railway, frontends Vercel
- Tests E2E Playwright : déclenchement manuel

Détail : [`.github/workflows/README.md`](.github/workflows/README.md)
