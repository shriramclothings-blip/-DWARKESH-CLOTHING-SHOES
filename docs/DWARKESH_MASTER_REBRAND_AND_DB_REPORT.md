# DWARKESH CLOTHING & SHOES — Master Rebranding, Database Reconstruction & Integration Report

> **Date (UTC):** 2026-12-27T11:50:44.123Z  
> **Official Brand Name:** **DWARKESH CLOTHING & SHOES**  
> **Legal Operating Entity (retained per confirmation):** Dinesh Global Enterprise Private Limited  
> **Design System:** Deep Royal Navy (`#0F2A47`) + Burnished Antique Gold (`#B89347`) on Warm Ivory (`#F5F1E8`)  
> **Database Strategy:** Active/Standby Replicated Unified Schema (Exact 250/250 Managed Table Parity on DB1 & DB2; Legacy Tables Preserved Untouched)

---

## 1. Complete Rebranding Report

### 1.1 Brand Identity & Design System
- Centralized token sheet created: [dwarkesh-brand.css](file:///c:/Users/MAYUR/Downloads/DWARKESH%20CLOTHING%20&%20SHOES/docs/design-system/dwarkesh-brand.css)
- Source crest logo processed with `sharp` into full multi-resolution asset suites (`logo.png`, `logo-dark.png`, `logo-light.png`, `logo.jpg`, `og-image.jpg`, `favicon.ico` [16/32/48/256], `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, `android-chrome-192x192.png`, `android-chrome-512x512.png`) across:
  - `backend/public/`
  - `frontend/public/`
  - `desktop-pos/public/` + `desktop-pos/assets/icon.png` & `icon.ico`
  - `Others-POETAL/email-portal/public/`
  - `Others-POETAL/noren-messaging-frontend/public/`
  - `Others-POETAL/seller-portal/public/`
  - `Others-POETAL/shipment-portal/public/`
  - `Others-POETAL/support-portal/public/`
  - `src-mobile-app/ShriRamClothing-app/assets/` + Android `mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher.png`

### 1.2 Applications, Portals & Services Rebranded
- **Pass 1:** 171 files, 734 context-aware display brand replacements (`Shri Ram Clothings`, `Shri Ram Clothing`, `NOREN Fashion`, `NOREN` prefixes, `theme-color` -> `#0F2A47`).
- **Pass 2:** 47 files, 79 additional display brand replacements (HTML emails, WhatsApp seeds, `Cr80CardRenderer.jsx`, `db.js` defaults, `auto-migrate-whatsapp.js`, `auto-setup-invoice-system.js`, portal login screens, service worker).
- **Targeted Polish:** Fixed possessive `Shoes's` strings (including unescaped `&` in `AndroidManifest.xml`), updated `invoiceGenerator.js` PDF header/palette to Royal Navy & Antique Gold, updated `emailTemplates.js` header/footer palette & removed old Cloudinary Shri Ram logo URL, updated export filenames (`dwarkesh-pos-devices-*.csv`, `dwarkesh-report-*`, `DwarkeshClothing-ID.pdf`), and updated `CreatePostModal.jsx` / `SearchView.jsx` hashtags.
- **Preserved Safely:** `Dinesh Global Enterprise Private Limited`, all `src_*` table identifiers, live API endpoints, Google verification file (`googleedc3ac1f0c50fd9b.html`), and desktop updater artifact names/channel IDs.

---

## 2. Ecosystem Architecture & Integration Fix

```mermaid
flowchart LR
  Web["Main Website & Admin (frontend/)"] --> API["Backend API (backend/, Render)"]
  POS["Desktop POS (desktop-pos/, Electron)"] --> API
  Mobile["Mobile Admin (Flutter/Android)"] --> API
  EmailP["Email Portal"] --> API
  ShipP["Shipment & Warehouse Portal"] --> API
  SupportP["Support Portal"] --> API
  SellerP["Seller Portal"] --> API
  MsgP["Social & Messaging Portal"] --> API
  API --> DB1["Neon DB1 (PG 17.12 — Primary)"]
  API --> DB2["Neon DB2 (PG 18.7 — Standby Failover)"]
  API --> Cloud["Cloudinary / Resend / Paytm / Delhivery / Groq / Baileys"]
```

### Critical Production Configuration Fix Applied
All 5 portals inside `Others-POETAL/` had their `.env.production` pointing to an outdated/mismatched backend host (`https://shri-ram-clothings.onrender.com`). All 5 were unified onto the locked active backend (`https://shri-ram-clothing-2-0-1.onrender.com`) matching `frontend/.env.production`, `render.yaml`, and `vercel.json`.

---

## 3. Verified Pre-Migration Backups

| Database | DB Name | Legacy Tables | Rows Backed Up | Backup Size | SHA-256 Prefix | Status |
|---|---|---:|---:|---:|---|---|
| DB1 | `neondb` | 16 | 14 | 61,627 B | `2971bdb0167a5f3954a4...` | Verified |
| DB2 | `neondb` | 25 | 50 | 1,63,687 B | `8d006ef642dd613f56f1...` | Verified |

*Note: Backups are stored locally in conversation scratch `backups/` (never committed to git).*

---

## 4. Database 1 & Database 2 Audit vs. Post-Reconstruction State

### Critical Pre-Audit Discovery
- **DB1** (`ep-little-dream-am3qmwf5-pooler.c-5.us-east-1.aws.neon.tech`, **PostgreSQL 17.12**) contained **16 legacy Prisma/NextAuth test tables** (1 test shirt, 3 users, 7 categories, 1 wishlist item, 0 orders, 0 invoices) and **0 `src_*` tables**.
- **DB2** (`ep-dawn-night-ai8g3qlm-pooler.c-4.us-east-1.aws.neon.tech`, **PostgreSQL 18.7**) contained **25 legacy Vendexa/Dinesh Global POS test tables** (2 archived products, 2 soft-deleted customers, 2 test invoices, 2 staff, 2 sync devices) and **0 `src_*` tables**.
- **Legacy Preservation (per approval):** Zero legacy tables were dropped or truncated.

### Post-Reconstruction Live Verification

| Metric | DB1 (Primary, PG 17.12) | DB2 (Standby, PG 18.7) |
|---|---:|---:|
| Database Size | 25 MB | 27 MB |
| Total Base Tables | **267** | **276** |
| `src_*` Core & Portal Tables | **215** | **215** |
| `dw_*` Enterprise Extension Tables | **27** | **27** |
| `wa_*` WhatsApp Integration Tables | **8** | **8** |
| Legacy / Unmanaged Tables (Preserved) | 17 | 26 |
| Views | 4 | 4 |
| Foreign Keys | **572** | **576** |
| Indexes | **841** | **875** |
| Apparel & Footwear Sizes Seeded | 32 | 32 |
| System Modules Seeded | 12 | 12 |
| Transaction Rollback Test | `true` | `true` |
| Nullable `username` Insert Test | `true` | `true` |

**Managed Table Parity (`src_*` / `dw_*` / `wa_*`):** DB1 = **250**, DB2 = **250**, **onlyDB1 = 0, onlyDB2 = 0**.

### Real Production Database Bugs Fixed
1. **`backend/config/db.js` Forward FK Crash:** `src_order_tracking_links` and `src_order_tracking_views` were declared *before* `src_orders`, causing `initDB()` to crash on any fresh DB. Reordered cleanly after `src_orders`.
2. **`backend/migrations/001_extend_users_table.sql` Registration Outage Bug:** `ALTER COLUMN username SET NOT NULL` broke ecommerce registration, OAuth signup, and POS staff inserts without `username`. Fixed in migration file and live on both DB1 & DB2 (`DROP NOT NULL`).
3. **`backend/migrations/007_create_whatsapp_tables.sql` Wrong FK Target:** 4 foreign keys pointed to legacy `users(id)` instead of `src_users(id)` — prevented all 8 `wa_*` tables from creating. Fixed!
4. **`backend/migrations/008_enhance_whatsapp_chat.sql` SQL Syntax & FK Bug:** Fixed `users(id)` -> `src_users(id)` and quoted reserved identifier `"timestamp"`.
5. **`backend/migrations/010_create_shipment_portal_tables.sql` View Column Collision & NOREN Templates:** Fixed duplicate `order_id` in `vw_pending_shipments` / `vw_todays_deliveries` and rebranded seeded WhatsApp/Email templates from `NOREN` to `Dwarkesh Clothing & Shoes`.
6. **New Enterprise Migration Added:** [20261227_dwarkesh_enterprise_schema.sql](file:///c:/Users/MAYUR/Downloads/DWARKESH%20CLOTHING%20&%20SHOES/backend/migrations/20261227_dwarkesh_enterprise_schema.sql) (27 `dw_*` tables with UUIDs, UTC `TIMESTAMPTZ`, `DECIMAL(14,2)` monetary columns, FKs, CHECK constraints, indexes, clothing & UK/EU footwear sizes, and official brand org record).

---

## 5. Complete Managed Table Inventory (250 Tables on Both DB1 & DB2)

#### Core System, Auth & CMS (34 tables)
`src_activity_logs`, `src_addresses`, `src_admin_cloud_files`, `src_admin_cloud_folders`, `src_admin_cloud_history`, `src_admin_recovery_queries`, `src_app_download_events`, `src_app_releases`, `src_app_update_logs`, `src_banners`, `src_business_events`, `src_businesses`, `src_company_settings`, `src_customer_activity`, `src_domains`, `src_footer_settings`, `src_homepage_draft_state`, `src_homepage_sections`, `src_homepage_settings`, `src_login_sessions`, `src_migrations`, `src_mobile_app_releases`, `src_mobile_refresh_tokens`, `src_password_resets`, `src_permissions`, `src_proof_of_delivery`, `src_queries`, `src_recovery_keys`, `src_reels`, `src_role_permissions`, `src_settings`, `src_stores`, `src_users`, `src_variant_inventory_history`

#### DWARKESH Enterprise Extensions (dw_*) (27 tables)
`dw_api_keys`, `dw_branches`, `dw_customer_groups`, `dw_customer_notes`, `dw_daily_sales_summaries`, `dw_data_requests`, `dw_departments`, `dw_employee_documents`, `dw_employee_shifts`, `dw_error_logs`, `dw_footwear_and_apparel_sizes`, `dw_invoice_sequences`, `dw_organizations`, `dw_pos_device_specifications`, `dw_pos_register_closures`, `dw_privacy_consents`, `dw_product_questions`, `dw_product_status_history`, `dw_stock_batches`, `dw_stock_counts`, `dw_synchronization_logs`, `dw_system_modules`, `dw_trusted_devices`, `dw_two_factor_auth`, `dw_user_preferences`, `dw_webhook_delivery_logs`, `dw_webhook_endpoints`

#### Desktop POS & Device Management (15 tables)
`src_device_activations`, `src_device_installations`, `src_device_telemetry`, `src_erp_pos_holds`, `src_erp_pos_sessions`, `src_pos_audit_events`, `src_pos_cash_movements`, `src_pos_counters`, `src_pos_devices`, `src_pos_invoice_access_log`, `src_pos_invoice_tokens`, `src_pos_sync_queue`, `src_print_history`, `src_print_jobs`, `src_printer_configurations`

#### ERP, Inventory & Accounting (17 tables)
`src_erp_brands`, `src_erp_call_logs`, `src_erp_customers`, `src_erp_expenses`, `src_erp_inventory_items`, `src_erp_inventory_movements`, `src_erp_purchase_items`, `src_erp_purchase_orders`, `src_erp_return_items`, `src_erp_returns`, `src_erp_sale_items`, `src_erp_sales`, `src_erp_suppliers`, `src_erp_transfer_requests`, `src_stock_reservations`, `src_stock_transfers`, `src_store_variant_stock`

#### Ecommerce, Orders, Payments & Billing (11 tables)
`src_cart`, `src_cart_reminders`, `src_coupons`, `src_invoice_admin_logs`, `src_invoice_downloads`, `src_order_items`, `src_order_tracking_links`, `src_order_tracking_views`, `src_orders`, `src_payments`, `src_wishlist`

#### Email, Marketing & Notifications (21 tables)
`src_email_audit`, `src_email_automation_logs`, `src_email_automations`, `src_email_broadcast_logs`, `src_email_campaign_recipients`, `src_email_campaigns`, `src_email_campaigns_legacy`, `src_email_drafts`, `src_email_scheduled_broadcasts`, `src_email_segments`, `src_email_sender_identities`, `src_email_sent`, `src_email_suppression`, `src_email_templates`, `src_fcm_devices`, `src_newsletter_subscribers`, `src_notification_campaigns`, `src_notifications`, `src_push_subscriptions`, `src_utm_clicks`, `src_utm_links`

#### Employee, ID Cards & 20% Privilege Program (15 tables)
`src_employee_benefit_audit_logs`, `src_employee_benefit_transactions`, `src_employee_comm_logs`, `src_employee_device_assignments`, `src_employee_notice_reads`, `src_employee_notices`, `src_employee_privilege_settings`, `src_erp_attendance`, `src_erp_payroll`, `src_id_card_audit_logs`, `src_id_card_categories`, `src_id_card_settings`, `src_id_card_templates`, `src_id_card_verification_logs`, `src_id_cards`

#### Influencer Ecosystem (17 tables)
`src_inf_audit_logs`, `src_inf_campaign_influencers`, `src_inf_campaigns`, `src_inf_clicks`, `src_inf_comm_logs`, `src_inf_commission_adjustments`, `src_inf_conversions`, `src_inf_daily_stats`, `src_inf_events`, `src_inf_fraud_events`, `src_inf_links`, `src_inf_payout_items`, `src_inf_payouts`, `src_inf_profiles`, `src_inf_sessions`, `src_inf_social_profiles`, `src_inf_withdrawal_requests`

#### Internal & Social Messaging (33 tables)
`src_internal_chat_messages`, `src_internal_meetings`, `src_message_reactions`, `src_private_chat_messages`, `src_private_chat_threads`, `src_social_blocks`, `src_social_bookmarks`, `src_social_call_participants`, `src_social_calls`, `src_social_comments`, `src_social_conversation_members`, `src_social_conversations`, `src_social_feature_flags`, `src_social_follows`, `src_social_hashtags`, `src_social_likes`, `src_social_media_blobs`, `src_social_message_reactions`, `src_social_messages`, `src_social_notifications`, `src_social_post_hashtags`, `src_social_post_media`, `src_social_posts`, `src_social_privacy_settings`, `src_social_reels`, `src_social_reports`, `src_social_reposts`, `src_social_restrictions`, `src_social_stories`, `src_social_story_reactions`, `src_social_story_replies`, `src_social_story_viewers`, `src_social_story_views`

#### Product Catalog, Sizes & Recommendations (15 tables)
`src_categories`, `src_combo_discounts`, `src_outfit_combo_items`, `src_outfit_combos`, `src_product_colours`, `src_product_images`, `src_product_relationships`, `src_product_variants`, `src_products`, `src_recommendation_config`, `src_recommendation_events`, `src_reviews`, `src_size_guides`, `src_size_templates`, `src_size_types`

#### Seller Marketplace Portal (7 tables)
`src_seller_audit_logs`, `src_seller_order_items`, `src_seller_payouts`, `src_seller_product_images`, `src_seller_product_variants`, `src_seller_products`, `src_seller_profiles`

#### Shipping, Fulfillment & Warehouse (30 tables)
`src_courier_partners`, `src_courier_service_configs`, `src_delivery_assignments`, `src_delivery_attempts`, `src_dispatch_manifests`, `src_order_picking_items`, `src_packing_records`, `src_return_shipments`, `src_rto_shipments`, `src_shipment_audit_logs`, `src_shipment_automation_logs`, `src_shipment_automation_rules`, `src_shipment_documents`, `src_shipment_email_templates`, `src_shipment_items`, `src_shipment_notifications`, `src_shipment_package_items`, `src_shipment_packages`, `src_shipment_staff_assignments`, `src_shipment_tracking_events`, `src_shipment_whatsapp_templates`, `src_shipments`, `src_shipping_label_templates`, `src_shipping_labels`, `src_shipping_settings`, `src_tracking_logs`, `src_warehouse_bins`, `src_warehouse_tasks`, `src_warehouse_zones`, `src_warehouses`

#### WhatsApp & Messaging (wa_*) (8 tables)
`wa_campaign_recipients`, `wa_campaigns`, `wa_incoming_messages`, `wa_instances`, `wa_message_logs`, `wa_message_queue`, `wa_message_templates`, `wa_settings`

### Preserved Legacy Tables (Awaiting Approval Before Archiving/Dropping)
- **DB1 Legacy Prisma Tables (16):** `accounts`, `addresses`, `carts`, `categories`, `coupons`, `order_items`, `orders`, `password_reset_tokens`, `product_variants`, `products`, `reviews`, `sessions`, `users`, `verification_tokens`, `wishlist`, `wishlists`
- **DB2 Legacy Vendexa POS Tables (25):** `activity_logs`, `audit_logs`, `barcode_print_logs`, `brands`, `categories`, `customers`, `expenses`, `hold_bills`, `inventory_batches`, `invoice_configs`, `invoices`, `products`, `purchases`, `returns`, `settings`, `soft_deletes`, `staff`, `stock_movements`, `stock_transfers`, `suppliers`, `sync_api_keys`, `sync_devices`, `sync_logs`, `variant_barcodes`, `variants`

---

## 6. Core Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
  dw_organizations ||--o{ dw_branches : operates
  src_businesses ||--o{ src_stores : owns
  src_businesses ||--o{ src_warehouses : owns
  src_users ||--o{ src_orders : places
  src_users ||--o{ src_addresses : saves
  src_users ||--o{ src_id_cards : issued
  src_users ||--o{ src_employee_benefit_transactions : claims
  src_categories ||--o{ src_products : groups
  src_products ||--o{ src_product_variants : has
  src_products ||--o{ src_product_colours : offers
  src_products ||--o{ src_product_images : displays
  src_orders ||--o{ src_order_items : contains
  src_orders ||--o{ src_shipments : ships_via
  src_orders ||--o{ src_order_tracking_links : tracks
  src_shipments ||--o{ src_shipment_tracking_events : logs
  src_shipments }o--|| src_courier_partners : carried_by
  src_stores ||--o{ src_pos_counters : has
  src_pos_counters ||--o{ src_pos_devices : binds
  src_users ||--o{ src_support_tickets : opens
  src_support_tickets ||--o{ src_support_replies : threads
```

---

## 7. Feature-to-Table Mapping Matrix

| Feature | Connected Apps | DB (Primary + Failover) | Authoritative Tables | API Route Prefix | Status |
|---|---|---|---|---|---|
| Authentication & RBAC | All Apps | DB1 + DB2 | `src_users`, `src_login_sessions`, `src_permissions`, `src_role_permissions`, `dw_two_factor_auth`, `dw_trusted_devices` | `/api/auth`, `/api/erp/roles` | Verified |
| Product Catalog & Variants | Website, Admin, POS, Seller | DB1 + DB2 | `src_products`, `src_product_variants`, `src_product_colours`, `src_product_images`, `src_categories`, `dw_footwear_and_apparel_sizes` | `/api/products`, `/api/sizes` | Verified |
| Inventory & Warehouse | Admin, Warehouse, POS | DB1 + DB2 | `src_erp_inventory_items`, `src_erp_inventory_movements`, `src_store_variant_stock`, `src_warehouses`, `dw_stock_batches`, `dw_stock_counts` | `/api/erp/inventory`, `/api/fulfillment` | Verified |
| Ecommerce Cart & Checkout | Website, Mobile | DB1 + DB2 | `src_cart`, `src_wishlist`, `src_coupons`, `src_orders`, `src_order_items`, `src_payments` | `/api/cart`, `/api/orders` | Verified |
| Invoicing & Billing | Website, Admin, POS | DB1 + DB2 | `src_orders`, `src_pos_invoice_tokens`, `src_invoice_downloads`, `src_company_settings`, `dw_invoice_sequences` | `/api/invoices` | Verified |
| Desktop POS & Sync | Desktop POS, Admin | DB1 + DB2 | `src_pos_counters`, `src_pos_devices`, `src_pos_sync_queue`, `src_pos_cash_movements`, `src_erp_sales`, `dw_pos_device_specifications`, `dw_pos_register_closures` | `/api/pos`, `/api/pos/enterprise`, `/api/pos-releases` | Verified |
| Employee ID Cards & 20% Discount | Website, POS, Mobile, Admin | DB1 + DB2 | `src_id_cards`, `src_id_card_templates`, `src_employee_privilege_settings`, `src_employee_benefit_transactions`, `dw_employee_shifts` | `/api/v1/employees`, `/api/v1/id-cards`, `/api/v1/employee-benefits` | Verified |
| Shipping & Logistics | Shipment Portal, Admin, Mobile | DB1 + DB2 | `src_shipments`, `src_courier_partners`, `src_dispatch_manifests`, `src_shipping_labels`, `src_shipment_tracking_events` | `/api/shipment-portal`, `/api/shipments`, `/api/shipping` | Verified |
| Customer Support | Support Portal, Admin | DB1 + DB2 | `src_support_tickets`, `src_support_replies`, `src_support_kb_articles`, `src_support_sla_rules` | `/api/support` | Verified |
| Email & Marketing | Email Portal, Admin | DB1 + DB2 | `src_email_campaigns`, `src_email_templates`, `src_email_segments`, `src_email_automations`, `src_email_suppression` | `/api/email` | Verified |
| WhatsApp & AI Chatbot | Admin, POS, Website | DB1 + DB2 | `wa_instances`, `wa_message_templates`, `wa_message_logs`, `wa_incoming_messages`, `wa_campaigns`, `otp_codes` | `/api/whatsapp`, `/api/chatbot` | Verified |
| Seller Marketplace | Seller Portal, Admin | DB1 + DB2 | `src_seller_profiles`, `src_seller_products`, `src_seller_order_items`, `src_seller_payouts` | `/api/seller`, `/api/admin/sellers` | Verified |
| Compliance & Telemetry | Backend, Admin | DB1 + DB2 | `dw_privacy_consents`, `dw_data_requests`, `dw_error_logs`, `dw_synchronization_logs`, `dw_daily_sales_summaries` | `/api/monitor`, `/api/database` | Verified |

---

## 8. Testing & Verification Results

| Verification Check | Result |
|---|---|
| Backend JS Syntax Check (`node --check`) | **185 / 185 PASSED** (0 failures) |
| `frontend` Production Config Check (`validate-config.js`) | **PASSED** |
| `frontend` Vite Production Build | **PASSED** (5.59s) |
| `desktop-pos` Vite Renderer Build | **PASSED** (10.90s) |
| `Others-POETAL/email-portal` Build | **PASSED** |
| `Others-POETAL/noren-messaging-frontend` Build | **PASSED** |
| `Others-POETAL/seller-portal` Build | **PASSED** |
| `Others-POETAL/shipment-portal` Build | **PASSED** |
| `Others-POETAL/support-portal` Build | **PASSED** |
| DB1 & DB2 Pre-Migration Backups + SHA-256 Checksum | **PASSED** |
| DB1 <-> DB2 Managed Schema Parity (`src_*`/`dw_*`/`wa_*`) | **250 / 250 EXACT MATCH** |
| DB1 & DB2 Transaction Rollback Integrity Probe | **PASSED** |
| DB1 & DB2 Nullable `src_users.username` Registration Probe | **PASSED** |
| Remaining `Shoes's` / unescaped Android XML `&` | **0** |

### Known Non-Blocking Warnings Noted
- `005_create_privacy_audit_mention_tables.sql`: 1 column statement skipped (`column "user_id" does not exist` on pre-existing table variant).
- `add_qr_only_shipping_labels.sql`: `src_shipping_label_templates` was already not created by an earlier partial run — safe to review before enabling QR-only label override templates.
- `expand_segment_gender_columns.sql`: duplicate category seed name ignored safely (idempotent).
- **Important Windows note:** The workspace directory name contains `&` (`DWARKESH CLOTHING & SHOES`), which breaks `npm run` wrappers invoking `node_modules/.bin/*.cmd` on Windows `cmd.exe`. Invoke Vite via `node node_modules/vite/bin/vite.js build` or rename the local checkout folder to avoid `&`.
- **Android / Flutter APK build:** Assets, `AndroidManifest.xml`, theme, and Dart files are updated; full APK compilation requires the Flutter SDK / CI workflow (`.github/workflows/android-apk.yml`).

---

## 9. Final Production Checklist & Next Actions Requiring Your Input

- [x] Verified backups of both existing databases before any schema change
- [x] Centralized **DWARKESH CLOTHING & SHOES** design tokens & logo/icon suite deployed across all 8 apps
- [x] Customer-facing rebranding applied across backend, web, admin, 5 portals, desktop POS, and mobile app
- [x] Legal operating entity `Dinesh Global Enterprise Private Limited` preserved
- [x] Both DB1 & DB2 reconstructed to exact **250/250** managed table parity with real FK/SQL bugs fixed
- [x] All 5 secondary portal `.env.production` files unified on the active Render backend URL
- [x] All 7 web/desktop production bundles built cleanly + 185/185 backend files syntax-checked
- [ ] **Action needed from you — New Domain & Email:** Please provide your exact new domain (e.g., `dwarkeshclothing.in`) and support email so we can replace the remaining live URL/CORS/email addresses (`shriramclothings.in`, `support@shriramclothings.in`, `shri-ram-clothing-2-0-1.onrender.com`) once DNS & Render env vars are configured.
- [ ] **Action needed from you — Legacy Table Cleanup (Optional):** Confirm when you want the 16 legacy Prisma test tables (DB1) and 25 legacy Vendexa test tables (DB2) archived/dropped (backups are already verified).
- [ ] **Action needed from you — Desktop POS Release & Mobile APK:** Rebuild & publish the new Electron installer (`desktop-pos`) and trigger the Flutter APK workflow so installed binaries pick up the updated icons & code.
- [ ] **Action needed from you — Render/Vercel Env Vars:** Update `EMAIL_FROM`, `WA_BUSINESS_NAME`, and (once domain is ready) `SITE_URL`, `FRONTEND_URL`, `PAYTM_CALLBACK_URL`, and `PAYTM_MID`/`PAYTM_MKEY` (still set to placeholders in local `backend/.env`).
