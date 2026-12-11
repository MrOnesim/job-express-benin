# Job Express Bénin 🇧🇯

**Plateforme unifiée d'emploi et de services au Bénin** : offres d'emploi salariées **et**
missions ponctuelles rémunérées en mobile money, avec **paiement séquestré (escrow)**
pour garantir chaque transaction.

> Reconstruit de A à Z en Next.js fullstack — un seul dépôt, un seul déploiement Vercel,
> zéro serveur à gérer.

---

## ✨ Fonctionnalités

| Domaine | Détails |
|---|---|
| 🔐 **Authentification** | Inscription / connexion JWT (cookie httpOnly), rôles **Candidat · Employeur · Admin** |
| 💼 **Offres d'emploi** | Publication CDI/CDD/stage, salaires en FCFA, filtres (mot-clé, type, secteur, ville) |
| 🛠 **Missions rémunérées** | Budget en FCFA, sélection de prestataire, contre-propositions de tarif |
| 💰 **Escrow mobile money** | Blocage des fonds (MTN MoMo, Moov Money, Celtiis Cash), libération à la validation, commission plateforme 10 % (plafonnée à 25 000 FCFA) |
| ⚖️ **Litiges** | Ouverture par les parties, arbitrage admin : payer / rembourser, décisions tracées |
| ⭐ **Évaluations** | Notation 1–5 des deux parties après mission terminée |
| 🛡 **Modération** | Back-office admin : KPIs, mise à la une, fermeture d'annonces, arbitrage |
| 📊 **Sonnerie de santé** | `/api/health` avec vérification base de données |

## 🏗 Architecture

```
Next.js 14 (App Router, React 18, TypeScript strict)
├── Pages serveurs (RSC) : accueil, annonces, détail, dashboard, admin
├── Route Handlers : API REST sous /api/* (auth, jobs, applications, escrow, ratings, admin)
├── Middleware Edge : protection /dashboard et /admin (vérification JWT via jose)
├── Prisma 5 → PostgreSQL (Neon serverless, PgBouncer pooled)
├── Tailwind CSS (design system maison, sans dépendance UI lourde)
└── Vitest : règles métier (escrow, slug) testées
```

**Choix d'architecte assumés**
- **Un produit, pas deux** : l'ancienne base mélangeait un job board classique et une
  marketplace à escrow avec deux domaines de modèles concurrents. Ici un seul modèle
  `Job` avec un discriminant `OFFER | MISSION` — l'escrow n'existe que pour les missions.
- **Serverless-first** : Socket.io et Redis de l'ancienne version ne fonctionnent pas sur
  Vercel ; la messagerie temps réel a été remplacée par un suivi d'états clair côté
  dashboard. Le flux escrow est **simulé** (USSD fictif + confirmation) et documenté pour
  brancher les vraies API opérateurs + webhooks signés.
- **Zéro dépendance UI lourde** : composants maison Tailwind, build rapide, bundle léger.
- **Argent = fonctions pures testées** : `computeEscrowSplit`, `formatFcfa` — couvertes
  par Vitest.

## 🚀 Démarrage local

```bash
# 1. Dépendances
npm install

# 2. Variables d'environnement
cp .env.example .env
#   → renseigner DATABASE_URL (Neon pooled) + DIRECT_URL + JWT_SECRET

# 3. Schéma + données de démo
npm run db:push
npm run db:seed

# 4. Développement
npm run dev          # http://localhost:3000
```

### Comptes de démonstration (seed)

| Rôle | Email | Mot de passe |
|---|---|---|
| Admin | `admin@jobexpress.bj` | `Demo2026!` |
| Employeur | `rh@technobenin.bj` | `Demo2026!` |
| Employeur | `contact@btpcotonou.bj` | `Demo2026!` |
| Candidat | `ahouansou.dev@gmail.com` | `Demo2026!` |
| Candidat | `fatou.assistante@gmail.com` | `Demo2026!` |
| Candidat | `kodjo.plomberie@gmail.com` | `Demo2026!` |

## 🔌 API

| Méthode | Route | Description |
|---|---|---|
| `POST` | `/api/auth/register` · `/login` · `/logout` | Session JWT (cookie httpOnly) |
| `GET` | `/api/auth/me` | Utilisateur courant |
| `GET/POST` | `/api/jobs` | Liste filtrée / publication |
| `PATCH/DELETE` | `/api/jobs/:id` | Fermer, rouvrir, supprimer |
| `POST/GET` | `/api/jobs/:id/applications` | Postuler / lister (auteur) |
| `PATCH` | `/api/applications/:id` | ACCEPT / REJECT / WITHDRAW |
| `POST` | `/api/escrow/:jobId/fund` · `/confirm` · `/release` · `/refund` · `/dispute` | Cycle escrow complet |
| `POST` | `/api/ratings` | Évaluer une mission terminée |
| `PATCH` | `/api/admin/jobs/:id` | À la une / fermer (admin) |
| `POST` | `/api/admin/disputes/:escrowId/resolve` | Arbitrage (admin) |
| `GET` | `/api/health` | Sonde DB |

## 🧪 Qualité

```bash
npm run type-check   # TypeScript strict
npm test             # Vitest (règles d'argent, slugs)
npm run build        # build de production
```

CI GitHub Actions : install → prisma generate → type-check → tests → build.

## 🌍 Déploiement

**Vercel** (front + API serverless) avec **Neon PostgreSQL** :

1. Base Neon : `DATABASE_URL` (pooled) + `DIRECT_URL` (direct) en variables d'env.
2. `JWT_SECRET` (≥ 16 caractères) en variable d'env.
3. Build command : `prisma generate && next build` (déjà dans `vercel.json`).
4. Après le premier déploiement : `npm run db:push && npm run db:seed` en local (env de prod).

> ⚠️ **Paiements** : le flux mobile money est une **simulation fonctionnelle**
> (références + USSD fictifs). Pour la production, brancher les API MTN Bénin /
> Moov / CeltiisCash et remplacer `/confirm` par un **webhook signé**.

## 📄 Licence

MIT — voir [LICENSE](LICENSE).
