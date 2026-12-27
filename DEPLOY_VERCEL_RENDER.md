# DWARKESH CLOTHING & SHOES — Vercel & Render Deployment Guide

> **Operation Partner:** Dinesh Global Enterprises Private Limited

This repository is ready to deploy **1 Render Backend Web Service** + **6 Vercel Frontend Projects** with zero hardcoded legacy URLs.

---

## Step 1: Deploy Backend API on Render

1. Open [Render Dashboard](https://dashboard.render.com) → **New +** → **Blueprint** (or **Web Service**).
2. Connect GitHub repository: `shriramclothings-blip/-DWARKESH-CLOTHING-SHOES` (`main` branch).
3. Render automatically reads [`render.yaml`](render.yaml) (`rootDir: backend`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/health`).
4. Fill in all required secret/dashboard env vars (`sync: false`):
   - **Databases:** `DATABASE_URL_1`, `DATABASE_URL_2` (optional `DATABASE_URL_3`, `REDIS_URL`)
   - **Auth:** `JWT_SECRET`, `ADMIN_SECRET_KEY`, `MONITOR_SECRET`, `ADMIN_PASSWORD`
   - **Cloudinary:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - **Email (Resend):** `RESEND_API_KEY`
   - **Google OAuth & Push:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`
   - **Payments (Paytm):** `PAYTM_MID`, `PAYTM_MKEY`, `PAYTM_WEBSITE`, `PAYTM_CALLBACK_URL` (`https://<your-render-url>/api/orders/paytm/callback`)
   - **Shipping (Delhivery):** `DELHIVERY_API_TOKEN`, `DELHIVERY_RETURN_*`
   - **AI:** `GROQ_API_KEY`
   - **Public URLs (after deploy):** `PUBLIC_BACKEND_URL` & `BACKEND_URL` = `https://<your-render-url>`
5. Verify health check: `GET https://<your-render-url>/api/health` → `200 OK`.

> Note: Render automatically sets `RENDER_EXTERNAL_URL`. Do **not** set it to `localhost`.

---

## Step 2: Deploy All 6 Frontends on Vercel

Create one Vercel project per app from the same GitHub repository:

| Project | Root Directory | Required Vercel Environment Variables |
|---|---|---|
| **Main Website & Admin** | `.` (repo root) *(uses root `vercel.json` + `/api/product-og.js`)* | `VITE_API_URL=https://<api>/api`, `VITE_BACKEND_URL=https://<api>`, `VITE_SITE_URL=https://<web>`, `BACKEND_URL=https://<api>`, `SITE_URL=https://<web>`, `VITE_GOOGLE_CLIENT_ID`, `VITE_VAPID_PUBLIC_KEY` |
| **Seller Portal** | `Others-POETAL/seller-portal` | `VITE_API_URL=https://<api>/api`, `VITE_SITE_URL=https://<web>` |
| **Social / Messaging Portal** | `Others-POETAL/noren-messaging-frontend` | `VITE_API_URL=https://<api>/api`, `VITE_SOCKET_URL=https://<api>` |
| **Support Portal** | `Others-POETAL/support-portal` | `VITE_API_URL=https://<api>`, `VITE_SOCKET_URL=https://<api>`, `VITE_PORTAL_NAME=Dwarkesh Clothing & Shoes Support Portal` |
| **Email Portal** | `Others-POETAL/email-portal` | `VITE_API_URL=https://<api>/api`, `VITE_EMAIL_API_URL=https://<api>/api/email`, `VITE_SITE_URL=https://<web>`, `VITE_APP_NAME=Dwarkesh Clothing & Shoes Email Portal` |
| **Shipment & Warehouse Portal** | `Others-POETAL/shipment-portal` | `VITE_API_BASE_URL=https://<api>`, `VITE_SOCKET_URL=https://<api>`, `VITE_MAIN_WEBSITE_URL=https://<web>`, `VITE_ADMIN_PORTAL_URL=https://<web>/admin`, `VITE_PORTAL_NAME=Dwarkesh Clothing & Shoes Shipment Portal` |

*(Replace `<api>` with your new Render service URL and `<web>` with your Vercel/custom domain.)*

---

## Step 3: Post-Deploy Checklist

- Update `FRONTEND_URL` on Render with all 6 deployed Vercel/custom origins (comma-separated) for CORS.
- Update `PAYTM_CALLBACK_URL` on Render and Paytm Dashboard to `https://<api>/api/orders/paytm/callback`.
- Add all Vercel/custom domains to Google OAuth Authorized Origins.
- Login to Admin Dashboard (`/admin`) with `admin@dwarkeshclothing.in` and rotate the initial password.
- For **Desktop POS** & **Mobile Admin APK**, update the server URL inside app settings (or set `BACKEND_URL` GitHub Actions secret before running `.github/workflows/pos-release.yml` / `android-apk.yml`).
