# DWARKESH CLOTHING & SHOES — Production Deployment Reference

> **Operation Partner:** Dinesh Global Enterprises Private Limited  
> **Official Production Backend URL:** `https://dwarkesh-clothing-shoes.onrender.com`

## 1. Render Backend Service
- Blueprint: [`render.yaml`](render.yaml) (`name: dwarkesh-clothing-shoes`, `rootDir: backend`, `healthCheckPath: /api/health`)
- Pre-configured URLs: `RENDER_EXTERNAL_URL`, `PUBLIC_BACKEND_URL`, `BACKEND_URL` = `https://dwarkesh-clothing-shoes.onrender.com`
- Paytm Callback: `https://dwarkesh-clothing-shoes.onrender.com/api/orders/paytm/callback`
- Required Secret Env Vars (`sync: false`): `DATABASE_URL_1`, `DATABASE_URL_2`, `JWT_SECRET`, `ADMIN_SECRET_KEY`, `MONITOR_SECRET`, `ADMIN_PASSWORD`, `CLOUDINARY_*`, `RESEND_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `VAPID_*`, `PAYTM_MID`, `PAYTM_MKEY`, `PAYTM_WEBSITE`, `DELHIVERY_API_TOKEN`, `DELHIVERY_RETURN_*`, `GROQ_API_KEY`.

## 2. Connected Vercel Frontend Projects

| Project | Root Directory | Backend Configured |
|---|---|---|
| **Main Website & Admin** | `.` (repo root) | `https://dwarkesh-clothing-shoes.onrender.com` (`.env.production`, `vite.config.js`, `vercel.json`, `api/product-og.js`) |
| **Seller Portal** | `Others-POETAL/seller-portal` | `https://dwarkesh-clothing-shoes.onrender.com/api` |
| **Social / Messaging Portal** | `Others-POETAL/noren-messaging-frontend` | `https://dwarkesh-clothing-shoes.onrender.com/api` + Socket.IO |
| **Support Portal** | `Others-POETAL/support-portal` | `https://dwarkesh-clothing-shoes.onrender.com` + Socket.IO |
| **Email Portal** | `Others-POETAL/email-portal` | `https://dwarkesh-clothing-shoes.onrender.com/api/email` |
| **Shipment & Warehouse Portal** | `Others-POETAL/shipment-portal` | `https://dwarkesh-clothing-shoes.onrender.com` + Socket.IO |

## 3. Desktop POS & Mobile Admin App
- **Desktop POS (`desktop-pos`):** Defaults to `https://dwarkesh-clothing-shoes.onrender.com` (updater feed: `/api/pos-releases/feed`). Rebuild via `.github/workflows/pos-release.yml`.
- **Flutter Mobile Admin (`src-mobile-app/ShriRamClothing-app`):** Defaults to `https://dwarkesh-clothing-shoes.onrender.com`. Rebuild APK via `.github/workflows/android-apk.yml`.
