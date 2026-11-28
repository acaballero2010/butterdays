# Butter Days — Boutique Bakery Storefront

Production-ready interactive boutique bakery storefront built with **Vite**, **compiled Tailwind CSS**, **native ES modules**, and **Firebase** (Firestore, Auth, Storage, Hosting & atomic Cloud Functions).

## Features
- **Interactive Parisian Display Case & Countertop:** Photorealistic transparent bakery assets, white-gloved baker's hand cursor, drag-and-drop 6-slot wax-lined gift box, animated gloved-hand sauce pitcher pouring, and 3D vintage mechanical pink cash register.
- **Editorial Checkout & Payments:** Flip-clock pickup scheduler with real store hours & slot capacity limits, promo codes (`SWEET15`, `WELCOME2`), Sweet Club loyalty discount & points redemption, payment method selector (`Pay at Counter` or `Card / GCash / Maya`), slide-to-order confirmation, and final *"A little bag. A lovely day."* confirmation dialog.
- **Store Admin & CRM Console (Demo PIN: `1234`):** Live menu & pricing CRUD, stock & Sold Out controls, Kitchen Order Queue, Promo manager, Loyalty & Store settings, and Customer CRM.
- **Production Backend Ready:** Works immediately in local demo mode (`localStorage`) and automatically upgrades to live Firestore + atomic Cloud Function checkout when `.env.local` is configured.

## Commands

```bash
# Start Vite dev server (http://localhost:3000)
npm run dev

# Run automated storefront unit tests
npm test

# Build optimized production bundle (dist/)
npm run build

# Preview production bundle locally
npm run preview
```

## Connecting Firebase & Payments

1. Copy `.env.example` to `.env.local` and fill in your `VITE_FIREBASE_*` project credentials.
2. Deploy rules, hosting, and the atomic checkout Cloud Function (`functions/index.js`):
   ```bash
   firebase deploy
   ```
3. Set `VITE_CHECKOUT_API_URL` in `.env.local` to your deployed `createBakeryOrder` Cloud Function URL.
