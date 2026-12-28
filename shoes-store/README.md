# DWARKESH CLOTHING & SHOES — Dedicated Footwear Studio (`shoes-store`)

Standalone interactive footwear storefront and product management studio for **DWARKESH CLOTHING & SHOES** (Operation Partner: **Dinesh Global Enterprises Private Limited**).

## Features
- **Interactive Footwear Showcase Stage (`/`)** — Full-bleed colour-theme morphing stage with kinetic masked typography, 3D mouse-parallax shoe layer, hexagon spec stack, pill thumbnail carousel, keyboard arrows, scroll-wheel stepping, mobile swipe, flying-shoe Add-to-Bag animation, and free-shipping progress bar.
- **Full Footwear Catalogue (`/catalog`)** — Dynamic categories synced with `/api/footwear/categories`, gender tabs (All / Men / Women / Unisex / Specialized), IND/UK size filter, search, and sorting.
- **Interactive Size Guide & Foot-Length Finder** — Connected to `/api/footwear/size-charts`, `/api/footwear/products/:id/size-guide`, and `/api/footwear/size-finder`.
- **Full Product Quick-View & Complete Outfit Pairings** — Connects to `/api/products/:id` and `/api/recommendations/outfits/:productId`.
- **Live Bag, Checkout & Account** — Syncs with `/api/auth/*`, `/api/cart`, `/api/orders`, and `/api/orders/my`.
- **Built-in Footwear Admin Studio (`/admin`)** — Protected by admin JWT login; supports creating/uploading, editing, deleting, toggling display sections, managing footwear colourways & IND/UK 3–12 + half-size matrices, footwear specs, showcase colourway themes, and categories.

## Backend Connection
Connects directly to the live unified backend:
`https://dwarkesh-clothing-shoes.onrender.com/api`

Override via `.env`:
```env
VITE_API_URL=https://dwarkesh-clothing-shoes.onrender.com/api
```

## Run Locally
```bash
cd shoes-store
npm install
npm run dev   # http://localhost:5180
```

## Deploy to Vercel
Set **Root Directory** to `shoes-store` in Vercel. `vercel.json` is pre-configured for SPA routing and security headers.
