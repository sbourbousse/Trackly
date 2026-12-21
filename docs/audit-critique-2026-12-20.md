# Audit critique d'Arrivo (ex-Trackly) — 20 décembre 2026

But : reprendre le projet d'un œil neuf avant de prospecter les premiers clients (TPE, artisans, commerçants qui livrent eux-mêmes).
Méthode : lecture du code (`main`, commit `965a697`) et parcours des interfaces en local (back-office en mode démo sur le port 5173, app livreur sur le port 5175, en bureau et en mobile 375 px).

---

## 1. Verdict en une page

| Sujet | Note | En bref |
|---|---|---|
| Idée et cible | Bonne | Le besoin est réel (les TPE n'ont rien entre la feuille Excel et Onfleet). |
| Cœur métier backend | Correct | Le modèle commande → livraison → tournée tient, la séparation par client est en place. |
| **Sécurité** | **Bloquant** | N'importe qui connaissant un identifiant d'entreprise lit et modifie toutes ses données. Le temps réel n'est pas protégé du tout. |
| Clarté pour le client | Faible | Trop de concepts, trop de chiffres, des écrans pensés pour un « planificateur logistique » et pas pour un boulanger. |
| App livreur | Insuffisante | Connexion par un identifiant technique, pas de preuve de livraison, pas de bouton « appeler / naviguer » clair. |
| Promesse « le client suit sa livraison » | **Non tenue** | Rien n'envoie le lien de suivi au client final (ni SMS ni email). |
| Stack | Trop large | 5 applications, 4 frameworks front, 2 langages, pour un développeur seul. |
| Hébergement | Correct mais éclaté | 4 projets Vercel + Railway (API + Postgres). Ça marche, mais 5 déploiements et du CORS à maintenir. |

**Recommandation principale :** ne pas aller prospecter avec l'application telle quelle. Deux options sont réalistes (détail au §7) :

- **A. Reprendre et élaguer** (2 à 3 semaines) : corriger la sécurité, envoyer le lien de suivi, simplifier le parcours en 3 écrans, refaire la connexion livreur.
- **B. Repartir de zéro sur une stack resserrée** (3 à 5 semaines) : une seule application web (TypeScript) + Postgres, en réutilisant le modèle métier et les leçons de ce projet.

Dans les deux cas, le périmètre à viser pour les premiers tests est **plus petit** que l'existant, pas plus grand.

---

## 2. Sécurité (bloquant avant tout client réel)

1. **L'API fait confiance à l'en-tête `X-Tenant-Id`.** `TenantMiddleware` lit d'abord cet en-tête, et seulement s'il est absent l'identifiant contenu dans le jeton de connexion (JWT). Aucun endpoint métier n'exige d'être connecté (`RequireAuthorization` n'apparaît nulle part). Quiconque connaît l'identifiant d'une entreprise lit et supprime ses commandes, livreurs et tournées.
2. **Les identifiants d'entreprise fuient.** `GET /api/drivers/{driverId}/tenant` est public et renvoie l'identifiant de l'entreprise d'un livreur. Les endpoints `/api/tenants/default` et `/api/drivers/debug/all` existent : à vérifier qu'ils sont bien coupés en production.
3. **Le hub temps réel (`/hubs/tracking`) n'a aucune authentification.** N'importe qui peut rejoindre le groupe d'une livraison, envoyer de fausses positions GPS (`UpdateLocation`) ou un faux statut (`NotifyStatusChange`). `JoinDeliveryGroup` fait même passer une livraison « en cours » si on fournit un identifiant d'entreprise.
4. **La connexion livreur se fait par simple identifiant**, sans secret. L'écran affiche en plus « En développement : utilisez n'importe quel ID ».
5. **`POST /api/tenants/register` est public** et crée une entreprise sans compte.
6. **Le code de vérification email** est généré avec `System.Random`, n'expire pas et n'a pas de limite d'essais.
7. **Il n'y a ni limite de débit ni protection contre l'essai de mots de passe** sur `/api/auth/login`.
8. `docker-compose.override.yml` (local, non suivi par git) contient un secret JWT en clair : ne jamais le commiter.

À faire :
- Exiger le JWT sur tout `/api/*` non public et ne lire l'entreprise **que** depuis le jeton (supprimer l'en-tête).
- Donner au livreur un lien magique ou un code PIN par SMS/email, qui donne un jeton limité à son rôle.
- Authentifier le hub et vérifier côté serveur qui a le droit d'émettre sur quelle livraison.
- Rendre le suivi public via un code court non devinable plutôt que l'identifiant de la livraison.

---

## 3. Clarté des interfaces par rapport au besoin client

### Qui est le client ?
C'est un artisan ou commerçant qui fait environ 70 livraisons par mois, souvent **lui-même ou avec un employé**, souvent depuis son **téléphone**. Son besoin tient en trois phrases :
1. « Je note qui je dois livrer aujourd'hui. »
2. « Je pars, je suis l'ordre, je coche. »
3. « Mes clients savent quand j'arrive et ne m'appellent plus. »

### Ce que l'application propose aujourd'hui
- **Trois concepts à comprendre : Commande, Livraison, Tournée.** Pour l'utilisateur, une « livraison » est la même chose qu'une « commande ». La « Livraison » est un détail technique (une commande affectée à un livreur) qui ne devrait pas apparaître dans le menu.
- **Un menu en double** : « Listes » (Commandes, Livraisons, Livreurs) et « Création » (Créer commande, Créer tournée, Créer livreur). « Créer tournée » mène à `/deliveries/new`, donc le nom du menu ne correspond pas à l'adresse.
- **Une frise horaire en haut de toutes les pages** (0h–4h … 20h–24h, avec des carrés colorés et hachurés) et un sélecteur de date avec des points de pagination. C'est incompréhensible sans explication et ça prend de la place sur chaque écran.
- **Un tableau de bord orienté indicateurs** : « Tournées période », « Commandes à affecter », « Taux de réussite 29 % — Marge d'amélioration possible ». Un artisan veut voir « aujourd'hui : 7 livraisons, 2 faites, prochaine à 10 h 30 », pas des ratios.
- **Des badges de statut hachurés** (« En attente », « Planifiée ») qui donnent l'impression d'un écran en cours de chargement ou cassé.
- **Des données peu lisibles** : toutes les références s'affichent « DEMO-ORD » ou « DEMO-DEL », les livreurs apparaissent sous leur identifiant (« demo-driver-003 »), et les dates relatives (« Il y a 15h ») sont en rouge sans raison.
- **Des tableaux qui débordent** horizontalement dès 1024 px, et qui défilent sur le côté en mobile. Le back-office n'est pas utilisable confortablement sur téléphone.
- **Le mode démo n'affiche pas la carte** (« La carte n'est pas disponible en mode démo »), alors que c'est **l'argument de vente principal** et ce que tu montreras en prospection.
- **Le quota du mode démo affiche « 0 livraisons restantes »**, ce qui donne une mauvaise première impression.
- **Des fonctions de base manquent** : on ne peut pas modifier une commande (l'API n'a pas d'endpoint de modification), ni modifier ou supprimer un livreur.
- Des finitions : « Livreur non assigne » sans accent, « demo@trackly.com », un écran « Tournée 000 », et une route `/dashboard-01` restée du modèle shadcn.

### L'app livreur
- La connexion demande de taper un identifiant technique : c'est impossible à expliquer à un livreur.
- Sa couleur principale est le bleu, alors que le back-office est vert sarcelle : l'identité visuelle n'est pas cohérente.
- Elle n'a ni photo, ni signature, ni note de livraison (« laissé chez le voisin »), donc aucune preuve de livraison.
- Les styles sont écrits directement dans le code des pages (beaucoup de `style="…"`), ce qui rendra difficile de soigner l'interface.
- Ce qui va bien : l'envoi GPS, la barre de progression, le mode hors ligne.

### La page de suivi client
- Elle fonctionne techniquement (carte et temps réel), **mais personne ne la reçoit** : aucun envoi automatique du lien.
- Elle est construite avec Next.js 15 pour une seule page, ce qui est très lourd pour ce besoin.

### Le parcours cible proposé (3 écrans + 1)
1. **Aujourd'hui** (écran d'accueil) : la liste des livraisons du jour sur une carte, un bouton « + Ajouter », un bouton « Importer ». Chaque ligne affiche le client, l'adresse, le créneau, le statut en clair et le livreur.
2. **Tournée** : un glisser-déposer pour l'ordre, un bouton « Optimiser », un bouton « Envoyer au livreur ». Le livreur reçoit un lien par SMS ou email, sans identifiant à taper.
3. **Réglages** : l'entreprise, les livreurs, l'abonnement.
4. **Côté client final** : un SMS ou email « Votre livraison arrive entre 10 h et 10 h 30 », avec un lien vers la page de suivi.

Le mot « Livraison » remplace « Commande » partout. La notion technique de livraison disparaît de l'interface.

---

## 4. Choix techniques

### Inventaire actuel
| App | Stack | Lignes de code | Remarque |
|---|---|---|---|
| backend | .NET 9 Minimal API, EF Core, Postgres, SignalR, Resend | ~9 200 | Une partie des endpoints est dans `Program.cs` ; aucun test |
| frontend-business | SvelteKit, Svelte 5, Tailwind 4, shadcn-svelte, LayerChart, d3, dnd-kit | ~21 000 | Surdimensionné ; restes du modèle shadcn (`dashboard-01`, `app-sidebar.svelte` et `AppSidebar.svelte` en double) |
| frontend-driver | Svelte 5 + Vite (sans SvelteKit) | ~2 400 | Styles écrits dans les pages |
| frontend-tracking | Next.js 15, React, framer-motion, react-leaflet | ~1 500 | Un framework complet pour une seule page |
| frontend-landing-page | Next.js 14 | ~1 300 | Version de Next différente de celle du tracking |

### Ce qui est bien
- Svelte 5 et SvelteKit conviennent bien à un développeur seul.
- Postgres avec un modèle partagé et un filtre par entreprise est le bon choix.
- Stadia Maps et Nominatim reviennent beaucoup moins cher que Google Maps.
- Resend est déjà branché pour les emails, et peut servir **tout de suite** à envoyer le lien de suivi, gratuitement.

### Ce qui coûte cher en complexité
- **5 applications, 4 frameworks front (SvelteKit, Svelte+Vite, Next 15, Next 14) et 2 langages (C# et TypeScript).** Chaque fonction qui touche les deux côtés demande d'écrire les types deux fois (le dossier `shared/` prévu n'existe pas).
- **SignalR pour pousser une position toutes les 5 secondes** est plus que nécessaire : du sondage toutes les 10 à 15 s, ou du SSE, suffit pour ce volume et simplifie l'authentification.
- **Les migrations s'exécutent au démarrage de l'API**, ce qui est risqué en production.
- **L'interface s'appelle `IMapboxService` mais c'est Stadia qui l'implémente** ; `MapboxService` est du code mort, et la simulation GPS est désactivée.
- **La CI installe .NET 8** alors que le projet est en .NET 9.
- **Environ 100 fichiers Markdown**, dont 7 guides Railway à la racine. Une grande partie de cette documentation est obsolète ou contradictoire, et elle va induire en erreur le prochain agent.

### Stack recommandée si on repart de zéro (option B)
- **Une seule application SvelteKit en TypeScript** qui regroupe tout : back-office (`/app`), livreur (`/l/[token]`, installable sur mobile), suivi public (`/s/[code]`) et API (routes serveur). Optionnellement, la landing (`/`).
- **Postgres** avec Drizzle ou Prisma, et une isolation par entreprise faite au niveau des requêtes, voire avec la sécurité par ligne de Postgres (RLS).
- **Une authentification gérée** (Lucia/Better-Auth, ou Supabase Auth si on prend Supabase pour Postgres).
- **Le temps réel** en sondage ou SSE ; on pourra passer aux websockets plus tard si besoin.
- **Les services externes** : Resend pour les emails, Brevo ou Twilio pour les SMS, Stripe Billing, Stadia ou OSRM pour les itinéraires.
- Résultat : **1 dépôt, 1 langage, 1 déploiement**.

Si on garde l'existant (option A), il faut au minimum fusionner `frontend-driver` et `frontend-tracking` dans `frontend-business`, sous forme de routes, pour passer de 5 déploiements à 3 (API, application, landing).

---

## 5. Hébergement (Vercel + Railway)

**Aujourd'hui :** 4 projets Vercel (business, driver, tracking, landing) et Railway (API .NET + Postgres). Le déploiement passe par des workflows GitHub manuels, et le CORS est configuré par motifs pour les environnements de prévisualisation.

**Ce qui va bien :**
- Le coût reste faible (Vercel gratuit ou Hobby, Railway environ 5 à 20 $ par mois).
- Les URLs de prévisualisation sont pratiques.

**Ce qui pose problème :**
- **Vercel Hobby interdit l'usage commercial** : il faudra passer à Pro (20 $ par mois et par membre) dès qu'il y a des clients payants.
- Cinq déploiements à garder synchronisés, avec des variables d'environnement en plusieurs endroits, et le CORS entre domaines qui casse facilement.
- La base de données n'a pas de sauvegarde documentée.

**Recommandation :**
- Pour la phase de test : **un seul service sur Railway** (ou Render/Fly), avec l'application et sa base dans le même projet et le même domaine (`app.arrivo.pro`). Il n'y a alors plus de CORS. La landing peut rester sur Vercel ou devenir statique.
- Activer les sauvegardes Postgres (Railway Pro ou export quotidien).
- Héberger en Europe (RGPD : les données contiennent les adresses et téléphones des clients finaux).

---

## 6. Ce qui manque pour un test chez un vrai client

Il y a trois priorités. Ce qui n'est pas dans cette liste n'est pas nécessaire pour un premier test.

1. **La sécurité** (§2).
2. **Envoyer le lien de suivi au client final**, d'abord par email (Resend, gratuit), puis par SMS.
3. **Un accès livreur sans identifiant**, par lien magique.

Ensuite :
- Modifier ou annuler une livraison, et modifier ou supprimer un livreur.
- Une preuve de livraison (photo, et note libre).
- Un import CSV tolérant (Excel, colonnes approximatives) : c'est le premier contact du client avec le produit.
- Des mentions RGPD et un contrat de sous-traitance, puisque l'application traite les données des clients finaux.

Stripe n'est pas nécessaire pour les tout premiers testeurs : on peut leur offrir l'accès et facturer à la main.

---

## 7. Option A ou option B ?

| | A. Reprendre et élaguer | B. Repartir de zéro |
|---|---|---|
| Délai avant un premier client test | 2 à 3 semaines | 3 à 5 semaines |
| Risque | Dette cachée dans 21 000 lignes de front | Refaire ce qui marche déjà |
| Résultat | Toujours 2 langages et 3 déploiements | 1 langage, 1 déploiement |
| Adapté si… | Tu veux montrer quelque chose vite | Tu confies le travail à un agent (Fable) avec un cahier des charges net |

**Mon avis :** si un agent reprend le travail, **l'option B avec un périmètre volontairement réduit** est la plus saine. Le front actuel est surtout un empilement d'écrans, la valeur est dans le modèle métier et dans ce qu'on sait maintenant du besoin. À donner à l'agent :
- ce document ;
- `docs/metier/` (glossaire, règles, états) en le prévenant que la doc peut être obsolète ;
- le parcours cible du §3 ;
- la liste du §6.

Avant de coder, valide le parcours cible du §3 avec deux ou trois commerçants en leur montrant une maquette cliquable. Ça coûte une journée et ça évite de reconstruire les mauvais écrans.
