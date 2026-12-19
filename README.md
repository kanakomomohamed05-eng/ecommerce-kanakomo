# VoltTech — E-commerce High-Tech & Télécom

Application e-commerce complète construite avec **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase (Auth + PostgreSQL + RLS)** et **Stripe Checkout + Webhooks**.

## Fonctionnalités

- **Boutique & Catalogue** : Page d'accueil, catégories High-Tech & Télécom, recherche en temps réel, filtres par catégorie, tri par prix/nouveautés.
- **Fiches Produits** : Galerie photos, caractéristiques techniques, gestion du stock, avis clients persistés dans Supabase.
- **Panier & Checkout** : Panier persistant (`localStorage`), tiroir latéral avec barre de livraison gratuite (dès 150 €), page panier dédiée et formulaire de livraison.
- **Paiement Stripe** : Création de session Stripe Checkout côté serveur (`/api/checkout`) avec vérification des prix et stocks en base, et webhook Stripe (`/api/webhooks/stripe`) pour valider automatiquement les commandes et décrémenter les stocks.
- **Authentification & Espace Client** : Inscription, connexion, historique des commandes (`/account`).
- **Espace Admin (`/admin`)** : KPIs (chiffre d'affaires, commandes, stock faible), CRUD complet des produits, gestion des statuts de commandes et création de catégories.

## Configuration

1. **Supabase** : Déjà pré-configuré dans `.env.local` et les tables `shop_*` + 12 produits ont déjà été déployés sur votre projet Supabase.
2. **Stripe** : Ajoutez vos clés dans `.env.local` :
   ```env
   STRIPE_SECRET_KEY=sk_test_...
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   SUPABASE_SERVICE_ROLE_KEY=eyJ...
   ```
3. **Webhooks Stripe en local** :
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```
4. **Activer un compte Administrateur** :
   Créez un compte via `/register`, puis rendez-vous sur `/admin` pour copier la requête SQL `INSERT INTO public.shop_admins` correspondant à votre utilisateur.

## Lancer le projet

```bash
npm run dev
```

Puis ouvrez [http://localhost:3000](http://localhost:3000).
