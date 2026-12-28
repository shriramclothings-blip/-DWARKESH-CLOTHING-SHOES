# DWARKESH CLOTHING & SHOES — Footwear Department, International Size Matrix & Full Outfit Engine Report

**Brand:** `DWARKESH CLOTHING & SHOES`  
**Operation Partner:** `Dinesh Global Enterprises Private Limited`  
**Migration:** `backend/migrations/20261228_footwear_and_outfit_engine.sql` (applied to BOTH DB1 & DB2 with zero drops/truncates; all 47 existing clothing categories preserved)

---

## 1. Footwear Categories (65 Seeded Dynamic Categories in `src_categories`)

- **Men's Footwear (21):** Casual Shoes, Formal Shoes, Sneakers, Sports Shoes, Running Shoes, Walking Shoes, Loafers, Slip-On Shoes, Derby Shoes, Oxford Shoes, Brogues, Boots, Chelsea Boots, Ankle Boots, Sandals, Slippers, Flip-Flops, Ethnic Footwear, Mojaris, Juttis, Wedding Footwear.
- **Women's Footwear (22):** Heels, High Heels, Block Heels, Kitten Heels, Wedges, Flats, Ballerinas, Sneakers, Casual Shoes, Formal Shoes, Sports Shoes, Running Shoes, Sandals, Slides, Slippers, Flip-Flops, Boots, Ankle Boots, Ethnic Footwear, Juttis, Mojaris, Wedding Footwear.
- **Unisex Footwear (10):** Sneakers, Casual Shoes, Sports Shoes, Running Shoes, Slides, Slippers, Sandals, Flip-Flops, Clogs & Comfort Clogs, Outdoor Footwear.
- **Specialized Footwear (12):** School Shoes, Work Shoes, Safety Shoes, Hiking Shoes, Trekking Shoes, Gym Shoes, Basketball Shoes, Football Shoes, Cricket Shoes, Cycling Shoes, Rain Shoes, Winter Boots.

All categories are dynamically manageable (create, edit, enable/disable, reorder, safe delete) via `Admin → Footwear Studio & Sizing`.

---

## 2. Database Schema Extensions & New Tables (Verified on DB1 & DB2)

### Extended Existing Unified Tables (Non-Destructive)
- `src_categories`: added `department`, `parent_id`, `footwear_group`, `description`, `seo_title`, `seo_description`.
- `src_products`: added `product_type`, `department`, `footwear_size_system`, `footwear_size_chart_id`.
- `src_product_variants`: added `size_ind`, `size_uk`, `size_us`, `size_eu`, `size_cm`, `manufacturer_size`, `is_half_size` + partial indexes.
- `src_recommendation_config`: added `weight_inventory`, `weight_popularity`, `weight_price`, `weight_season` and calibrated hybrid weights (Category 20%, Colour 20%, Occasion 15%, Style 15%, Preference 10%, Season 5%, Popularity 5%, Price 5%, Inventory 5%).

### New Dedicated Footwear & Outfit Tables
- `dw_footwear_size_systems` (7 rows: `IND`, `UK`, `US_MEN`, `US_WOMEN`, `EU`, `JP_CM`, `MONDOPOINT`)
- `dw_footwear_size_charts` (4 default charts: Men's Standard, Men's Athletic Half-Size, Women's Standard, Unisex Standard)
- `dw_footwear_size_chart_entries` (38 entries across whole & half sizes)
- `dw_footwear_size_conversions` (19 reference rows IND/UK `3`–`12` incl. half sizes `3.5`–`11.5`)
- `dw_footwear_attributes` (9 attributes) & `dw_footwear_attribute_values` (56 values)
- `dw_footwear_product_details` (1:1 FK → `src_products`)
- `dw_footwear_measurement_guides` (1 official 7-step guide with disclaimer)
- `dw_customer_foot_measurements` (opt-in customer saved measurements; explicit consent enforced)
- `dw_outfit_feedback_events` (impressions/clicks/conversions attribution)

```mermaid
erDiagram
  src_categories ||--o{ src_products : "categorizes"
  src_products ||--o| dw_footwear_product_details : "has footwear specs"
  src_products ||--o{ src_product_variants : "has color x size SKUs"
  dw_footwear_size_charts ||--o{ dw_footwear_size_chart_entries : "defines sizes"
  dw_footwear_size_charts ||--o{ dw_footwear_product_details : "authoritative chart"
  dw_footwear_attributes ||--o{ dw_footwear_attribute_values : "has options"
  src_users ||--o{ dw_customer_foot_measurements : "opt-in saved sizes"
  src_outfit_combos ||--o{ src_outfit_combo_items : "contains pieces"
  src_products ||--o{ dw_outfit_feedback_events : "tracked"
```

---

## 3. International Footwear Size Reference (Illustrative — Product Chart Is Authoritative)

| IND / UK | US Men's | US Women's | EU | Foot Length (cm) | Mondopoint (mm) |
|---:|---:|---:|---:|---:|---:|
| 3 | 4 | 5 | 36 | 22.0 | 220 |
| 4 | 5 | 6 | 37 | 23.0 | 230 |
| 5 | 6 | 7 | 38 | 23.5 | 235 |
| 6 | 7 | 8 | 39 | 24.5 | 245 |
| 7 | 8 | 9 | 40 | 25.0 | 250 |
| 8 | 9 | 10 | 41–42 | 26.0 | 260 |
| 9 | 10 | 11 | 42–43 | 27.0 | 270 |
| 10 | 11 | 12 | 44 | 28.0 | 280 |
| 11 | 12 | 13 | 45 | 29.0 | 290 |
| 12 | 13 | 14 | 46 | 30.0 | 300 |

*(Half sizes `3.5`–`11.5` seeded in `dw_footwear_size_conversions` and enabled conditionally per chart/product.)*

---

## 4. API Endpoints (`/api/footwear`)

- **Public:** `GET /home`, `GET /categories`, `GET /products`, `GET /size-systems`, `GET /size-charts`, `GET /size-charts/:id`, `GET /conversions`, `GET /attributes`, `GET /measurement-guide`, `GET /products/:id/size-guide`, `POST /size-finder`.
- **Customer (JWT):** `GET /my-measurements`, `POST /my-measurements` (requires `consent_saved: true`), `DELETE /my-measurements/:id`.
- **Admin (JWT + RBAC):** `POST/PUT/DELETE /categories`, `POST/PUT/DELETE /size-charts`, `PUT /products/:id/details` (atomic footwear attributes + international size matrix with server-side duplicate SKU/barcode rejection).
- **POS & Mobile Reuse:** `backend/controllers/posDesktopController.js` `lookupByCode` extended to return `product_type`, `department`, `footwear_size_system`, `size_ind`, `size_uk`, `size_us`, `size_eu`, `size_cm`, `manufacturer_size`, `is_half_size` — automatically available to both **Desktop POS** and **Mobile Admin POS bridge**.

---

## 5. Intelligent Full Outfit Recommendation Upgrade

- Upgraded `ProductRelationshipService.js` with `footwear` as a first-class pillar (`formal_footwear`, `casual_footwear`, `sports_footwear`, `ethnic_footwear`, `heel_footwear` sub-roles).
- Upgraded `OutfitCombinationService.js` to build bidirectional **3-piece Complete Outfits (`Upper Wear + Bottom Wear + Footwear`)** when viewing ANY item type (Shirt, T-Shirt, Jeans/Trousers, Ethnic Wear, OR Footwear).
- Upgraded `CompleteYourLook.jsx` with `UPPER WEAR` / `BOTTOM WEAR` / `FOOTWEAR` slot labels and international size display (`UK 8 / EU 42`) alongside Swap & live price recalculation.

---

## 6. Verification & Feature Status Matrix

| Feature | DB Connected | API Connected | Website Ready | POS / Mobile | Tests Passed |
|---|---|---|---|---|---|
| Dedicated `/footwear` Dept & Nav | Yes (DB1 & DB2) | Yes (`/api/footwear/home`) | Yes (`FootwearHome.jsx`) | Shared API | Yes |
| 65 Footwear Categories (CRUD) | Yes (65 rows) | Yes | Yes (`AdminFootwearStudio.jsx`) | Shared API | Yes |
| 7 Int'l Size Systems & Half Sizes | Yes (7 sys / 38 entries) | Yes | Yes (`FootwearSizeGuideModal.jsx`) | Barcode lookup | Yes |
| Interactive Size Finder + Disclaimer | Yes | Yes (`POST /size-finder`) | Yes | Shared API | Yes (cm & in) |
| Footwear Variant SKU / EAN-13 Matrix | Yes | Yes | Yes (`AdminFootwearStudio.jsx`) | Yes | Yes |
| 3-Piece Bidirectional Outfit Engine | Yes | Yes | Yes (`CompleteYourLook.jsx`) | Shared API | Yes (9/9 pass) |
| Preserved Clothing System | Yes (47 cats untouched) | Yes | Yes | Yes | Yes |

### Modified / New Files
- **New:** `backend/migrations/20261228_footwear_and_outfit_engine.sql`, `backend/services/FootwearSizingService.js`, `backend/controllers/footwearController.js`, `backend/routes/footwear.js`, `frontend/src/components/FootwearSizeGuideModal.jsx`, `frontend/src/pages/FootwearHome.jsx`, `frontend/src/pages/admin/erp/AdminFootwearStudio.jsx`, `docs/FOOTWEAR_AND_OUTFIT_ENGINE_REPORT.md`
- **Modified:** `backend/server.js`, `backend/services/ProductRelationshipService.js`, `backend/services/OutfitCombinationService.js`, `backend/controllers/posDesktopController.js`, `frontend/src/App.jsx`, `frontend/src/components/Navbar.jsx`, `frontend/src/components/CompleteYourLook.jsx`, `frontend/src/pages/ProductDetail.jsx`, `frontend/src/pages/admin/AdminDashboard.jsx`, `frontend/src/pages/admin/erpConfig.js`

### Remaining Operational Notes
- Initial footwear catalog starts at `0` published shoe SKUs — add real footwear products and photography from **Admin → Footwear Studio & Sizing**.
- Cloud deployments (Vercel/Render) pick up these changes on push; run `START_FRONTEND_ONLY.bat --rebuild` locally once free RAM permits if using the local static launcher.
- Dedicated mobile Flutter UI screens for creating shoe charts on-device can call the exact `/api/footwear/*` endpoints already live on Render.
