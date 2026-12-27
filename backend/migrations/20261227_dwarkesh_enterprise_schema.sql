-- ═══════════════════════════════════════════════════════════════════════════
-- DWARKESH CLOTHING & SHOES — Enterprise Database Reconstruction Extension
-- Non-destructive, idempotent migration (PostgreSQL 17+ / 18+)
-- Preserves all existing src_* & wa_* tables and all legacy tables.
-- Adds missing Phase 3 enterprise domain tables with UTC TIMESTAMPTZ,
-- DECIMAL(14,2) monetary precision, UUID correlation IDs, FKs, & indexes.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── A. Core Organization & Governance ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS dw_organizations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              VARCHAR(120) UNIQUE NOT NULL,
  brand_name        VARCHAR(200) NOT NULL DEFAULT 'DWARKESH CLOTHING & SHOES',
  legal_entity_name VARCHAR(250) NOT NULL DEFAULT 'Dinesh Global Enterprises Private Limited',
  currency          VARCHAR(10)  NOT NULL DEFAULT 'INR',
  timezone          VARCHAR(64)  NOT NULL DEFAULT 'Asia/Kolkata',
  primary_color     VARCHAR(16)  NOT NULL DEFAULT '#0F2A47',
  accent_color      VARCHAR(16)  NOT NULL DEFAULT '#B89347',
  surface_color     VARCHAR(16)  NOT NULL DEFAULT '#F5F1E8',
  gstin             VARCHAR(30),
  pan               VARCHAR(20),
  support_email     VARCHAR(180),
  support_phone     VARCHAR(32),
  address           TEXT,
  metadata          JSONB        NOT NULL DEFAULT '{}'::jsonb,
  is_active         BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_branches (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES dw_organizations(id) ON DELETE CASCADE,
  store_id        INTEGER REFERENCES src_stores(id) ON DELETE SET NULL,
  branch_code     VARCHAR(40) UNIQUE NOT NULL,
  name            VARCHAR(200) NOT NULL,
  branch_type     VARCHAR(40)  NOT NULL DEFAULT 'retail' CHECK (branch_type IN ('retail','flagship','warehouse','outlet','head_office')),
  city            VARCHAR(100),
  state           VARCHAR(100),
  pincode         VARCHAR(15),
  address         TEXT,
  phone           VARCHAR(32),
  email           VARCHAR(180),
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_departments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES dw_organizations(id) ON DELETE CASCADE,
  code            VARCHAR(40) UNIQUE NOT NULL,
  name            VARCHAR(150) NOT NULL,
  description     TEXT,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_system_modules (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_key  VARCHAR(80) UNIQUE NOT NULL,
  module_name VARCHAR(160) NOT NULL,
  category    VARCHAR(60)  NOT NULL,
  is_enabled  BOOLEAN      NOT NULL DEFAULT TRUE,
  config      JSONB        NOT NULL DEFAULT '{}'::jsonb,
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_user_preferences (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    INTEGER UNIQUE REFERENCES src_users(id) ON DELETE CASCADE,
  theme      VARCHAR(20) NOT NULL DEFAULT 'light' CHECK (theme IN ('light','dark','system')),
  language   VARCHAR(16) NOT NULL DEFAULT 'en-IN',
  prefs      JSONB       NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_error_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service     VARCHAR(100) NOT NULL,
  severity    VARCHAR(20)  NOT NULL DEFAULT 'error' CHECK (severity IN ('debug','info','warn','error','critical')),
  message     TEXT         NOT NULL,
  stack_trace TEXT,
  request_id  VARCHAR(120),
  user_id     INTEGER REFERENCES src_users(id) ON DELETE SET NULL,
  context     JSONB        NOT NULL DEFAULT '{}'::jsonb,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_dw_error_logs_created ON dw_error_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dw_error_logs_severity ON dw_error_logs(severity, created_at DESC);

-- ── B. Security & Trusted Devices ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS dw_two_factor_auth (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       INTEGER UNIQUE REFERENCES src_users(id) ON DELETE CASCADE,
  method        VARCHAR(20) NOT NULL DEFAULT 'totp' CHECK (method IN ('totp','whatsapp','email')),
  secret_enc    TEXT,
  backup_hashes JSONB       NOT NULL DEFAULT '[]'::jsonb,
  is_enabled    BOOLEAN     NOT NULL DEFAULT FALSE,
  enabled_at    TIMESTAMPTZ,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_api_keys (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         VARCHAR(150) NOT NULL,
  key_prefix   VARCHAR(16)  NOT NULL,
  key_hash     VARCHAR(255) UNIQUE NOT NULL,
  scopes       JSONB        NOT NULL DEFAULT '[]'::jsonb,
  owner_id     INTEGER REFERENCES src_users(id) ON DELETE SET NULL,
  last_used_at TIMESTAMPTZ,
  expires_at   TIMESTAMPTZ,
  revoked_at   TIMESTAMPTZ,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_trusted_devices (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         INTEGER REFERENCES src_users(id) ON DELETE CASCADE,
  device_hash     VARCHAR(255) NOT NULL,
  device_label    VARCHAR(180),
  ip_address      VARCHAR(64),
  user_agent      TEXT,
  last_seen_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  trusted_until   TIMESTAMPTZ,
  is_revoked      BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, device_hash)
);

-- ── C. Customer Extensions ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS dw_customer_groups (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             VARCHAR(120) UNIQUE NOT NULL,
  description      TEXT,
  discount_percent DECIMAL(5,2) NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
  is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_customer_notes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id INTEGER REFERENCES src_users(id) ON DELETE CASCADE,
  author_id   INTEGER REFERENCES src_users(id) ON DELETE SET NULL,
  note        TEXT        NOT NULL,
  is_pinned   BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_dw_customer_notes_cust ON dw_customer_notes(customer_id, created_at DESC);

-- ── D. Clothing & Footwear Catalog Extensions ──────────────────────────────
CREATE TABLE IF NOT EXISTS dw_footwear_and_apparel_sizes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_type VARCHAR(30) NOT NULL CHECK (domain_type IN ('clothing_alpha','clothing_numeric','footwear_uk','footwear_eu','footwear_us','free_size')),
  size_label  VARCHAR(24) NOT NULL,
  numeric_val DECIMAL(6,2),
  chest_cm    DECIMAL(6,2),
  waist_cm    DECIMAL(6,2),
  foot_len_cm DECIMAL(6,2),
  sort_order  INTEGER     NOT NULL DEFAULT 0,
  is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
  UNIQUE(domain_type, size_label)
);

CREATE TABLE IF NOT EXISTS dw_product_questions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  INTEGER REFERENCES src_products(id) ON DELETE CASCADE,
  user_id     INTEGER REFERENCES src_users(id) ON DELETE SET NULL,
  question    TEXT        NOT NULL,
  answer      TEXT,
  answered_by INTEGER REFERENCES src_users(id) ON DELETE SET NULL,
  is_public   BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  answered_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS dw_product_status_history (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  INTEGER REFERENCES src_products(id) ON DELETE CASCADE,
  from_status VARCHAR(40),
  to_status   VARCHAR(40) NOT NULL,
  changed_by  INTEGER REFERENCES src_users(id) ON DELETE SET NULL,
  reason      TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── E. Inventory Batch & Cycle Count Tracking ──────────────────────────────
CREATE TABLE IF NOT EXISTS dw_stock_batches (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_code        VARCHAR(80) UNIQUE NOT NULL,
  product_id        INTEGER REFERENCES src_products(id) ON DELETE RESTRICT,
  variant_id        INTEGER REFERENCES src_product_variants(id) ON DELETE RESTRICT,
  warehouse_id      INTEGER REFERENCES src_warehouses(id) ON DELETE SET NULL,
  received_qty      INTEGER        NOT NULL DEFAULT 0 CHECK (received_qty >= 0),
  available_qty     INTEGER        NOT NULL DEFAULT 0 CHECK (available_qty >= 0),
  unit_cost         DECIMAL(14,2)  NOT NULL DEFAULT 0.00 CHECK (unit_cost >= 0),
  received_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  created_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_stock_counts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  count_code    VARCHAR(60) UNIQUE NOT NULL,
  warehouse_id  INTEGER REFERENCES src_warehouses(id) ON DELETE SET NULL,
  store_id      INTEGER REFERENCES src_stores(id) ON DELETE SET NULL,
  status        VARCHAR(30) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_progress','reconciled','cancelled')),
  counted_by    INTEGER REFERENCES src_users(id) ON DELETE SET NULL,
  summary       JSONB       NOT NULL DEFAULT '{}'::jsonb,
  started_at    TIMESTAMPTZ,
  completed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── F. POS Device Specs, Register Closures & Invoice Sequences ─────────────
CREATE TABLE IF NOT EXISTS dw_pos_device_specifications (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  installation_id  VARCHAR(120) UNIQUE NOT NULL,
  device_name      VARCHAR(180),
  os_platform      VARCHAR(80),
  os_version       VARCHAR(80),
  cpu_model        VARCHAR(160),
  ram_gb           DECIMAL(6,2),
  disk_free_gb     DECIMAL(10,2),
  app_version      VARCHAR(40),
  printer_model    VARCHAR(160),
  scanner_model    VARCHAR(160),
  ip_address       VARCHAR(64),
  last_reported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata         JSONB       NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS dw_pos_register_closures (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  closure_code     VARCHAR(80) UNIQUE NOT NULL,
  store_id         INTEGER REFERENCES src_stores(id) ON DELETE SET NULL,
  installation_id  VARCHAR(120),
  opened_by        INTEGER REFERENCES src_users(id) ON DELETE SET NULL,
  closed_by        INTEGER REFERENCES src_users(id) ON DELETE SET NULL,
  opening_cash     DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  expected_cash    DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  counted_cash     DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  variance_amount  DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  total_upi        DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  total_card       DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  total_sales      DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  notes            TEXT,
  opened_at        TIMESTAMPTZ   NOT NULL,
  closed_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_invoice_sequences (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  series_key     VARCHAR(40) UNIQUE NOT NULL,
  prefix         VARCHAR(20) NOT NULL DEFAULT 'DWK',
  financial_year VARCHAR(12) NOT NULL,
  current_value  BIGINT      NOT NULL DEFAULT 0,
  padding_length INTEGER     NOT NULL DEFAULT 5,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── G. Employee Shifts & Documents ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS dw_employee_shifts (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       VARCHAR(100) NOT NULL,
  start_time TIME         NOT NULL,
  end_time   TIME         NOT NULL,
  grace_mins INTEGER      NOT NULL DEFAULT 15,
  is_active  BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_employee_documents (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     INTEGER REFERENCES src_users(id) ON DELETE CASCADE,
  doc_type    VARCHAR(60) NOT NULL,
  title       VARCHAR(200) NOT NULL,
  file_url    TEXT         NOT NULL,
  verified_by INTEGER REFERENCES src_users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ── H. Webhooks, API Logs & Background Job Telemetry ───────────────────────
CREATE TABLE IF NOT EXISTS dw_webhook_endpoints (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         VARCHAR(150) NOT NULL,
  url          TEXT         NOT NULL,
  events       JSONB        NOT NULL DEFAULT '[]'::jsonb,
  secret_hash  VARCHAR(255) NOT NULL,
  is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_webhook_delivery_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint_id  UUID REFERENCES dw_webhook_endpoints(id) ON DELETE CASCADE,
  event_type   VARCHAR(100) NOT NULL,
  payload      JSONB        NOT NULL DEFAULT '{}'::jsonb,
  http_status  INTEGER,
  response_ms  INTEGER,
  attempt_num  INTEGER      NOT NULL DEFAULT 1,
  error_msg    TEXT,
  delivered_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_dw_wh_deliv_created ON dw_webhook_delivery_logs(delivered_at DESC);

CREATE TABLE IF NOT EXISTS dw_synchronization_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sync_type     VARCHAR(60) NOT NULL,
  source_db     VARCHAR(40) NOT NULL,
  target_db     VARCHAR(40) NOT NULL,
  tables_synced INTEGER     NOT NULL DEFAULT 0,
  rows_synced   BIGINT      NOT NULL DEFAULT 0,
  status        VARCHAR(20) NOT NULL CHECK (status IN ('running','success','partial','failed')),
  error_summary TEXT,
  started_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at  TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS dw_daily_sales_summaries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  summary_date    DATE          NOT NULL,
  channel         VARCHAR(30)   NOT NULL CHECK (channel IN ('online','pos','seller','employee','all')),
  store_id        INTEGER REFERENCES src_stores(id) ON DELETE SET NULL,
  order_count     INTEGER       NOT NULL DEFAULT 0,
  gross_revenue   DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  discount_total  DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  tax_total       DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  refund_total    DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  net_revenue     DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  UNIQUE(summary_date, channel, store_id)
);

-- ── I. Legal & Privacy Compliance ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS dw_privacy_consents (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      INTEGER REFERENCES src_users(id) ON DELETE SET NULL,
  email        VARCHAR(180),
  consent_type VARCHAR(60) NOT NULL,
  version      VARCHAR(24) NOT NULL,
  granted      BOOLEAN     NOT NULL,
  ip_address   VARCHAR(64),
  recorded_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_data_requests (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      INTEGER REFERENCES src_users(id) ON DELETE SET NULL,
  request_type VARCHAR(20) NOT NULL CHECK (request_type IN ('export','deletion')),
  status       VARCHAR(24) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed','rejected')),
  notes        TEXT,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- ── Seed Official Brand Metadata (Idempotent) ──────────────────────────────
INSERT INTO dw_organizations (slug, brand_name, legal_entity_name, primary_color, accent_color, surface_color, support_email, support_phone, address)
VALUES (
  'dwarkesh-clothing-shoes',
  'DWARKESH CLOTHING & SHOES',
  'Dinesh Global Enterprises Private Limited',
  '#0F2A47',
  '#B89347',
  '#F5F1E8',
  'support@dwarkeshclothing.in',
  '+917984626447',
  'Silver Square Link, Near Sravan Choukdi, Bharuch, Gujarat - 392001'
)
ON CONFLICT (slug) DO UPDATE SET
  brand_name        = EXCLUDED.brand_name,
  legal_entity_name = EXCLUDED.legal_entity_name,
  primary_color     = EXCLUDED.primary_color,
  accent_color      = EXCLUDED.accent_color,
  surface_color     = EXCLUDED.surface_color,
  updated_at        = NOW();

INSERT INTO dw_invoice_sequences (series_key, prefix, financial_year, current_value, padding_length)
VALUES
  ('online_default', 'DWK', '2026-27', 0, 5),
  ('pos_default',    'DWP', '2026-27', 0, 5)
ON CONFLICT (series_key) DO NOTHING;

-- Seed Clothing & Footwear Sizes
INSERT INTO dw_footwear_and_apparel_sizes (domain_type, size_label, numeric_val, sort_order) VALUES
  ('clothing_alpha', 'XS', 1, 1),
  ('clothing_alpha', 'S',  2, 2),
  ('clothing_alpha', 'M',  3, 3),
  ('clothing_alpha', 'L',  4, 4),
  ('clothing_alpha', 'XL', 5, 5),
  ('clothing_alpha', 'XXL', 6, 6),
  ('clothing_alpha', '3XL', 7, 7),
  ('clothing_numeric', '28', 28, 10),
  ('clothing_numeric', '30', 30, 11),
  ('clothing_numeric', '32', 32, 12),
  ('clothing_numeric', '34', 34, 13),
  ('clothing_numeric', '36', 36, 14),
  ('clothing_numeric', '38', 38, 15),
  ('clothing_numeric', '40', 40, 16),
  ('clothing_numeric', '42', 42, 17),
  ('clothing_numeric', '44', 44, 18),
  ('footwear_uk', 'UK 6',  6, 20),
  ('footwear_uk', 'UK 7',  7, 21),
  ('footwear_uk', 'UK 8',  8, 22),
  ('footwear_uk', 'UK 9',  9, 23),
  ('footwear_uk', 'UK 10', 10, 24),
  ('footwear_uk', 'UK 11', 11, 25),
  ('footwear_uk', 'UK 12', 12, 26),
  ('footwear_eu', 'EU 39', 39, 30),
  ('footwear_eu', 'EU 40', 40, 31),
  ('footwear_eu', 'EU 41', 41, 32),
  ('footwear_eu', 'EU 42', 42, 33),
  ('footwear_eu', 'EU 43', 43, 34),
  ('footwear_eu', 'EU 44', 44, 35),
  ('footwear_eu', 'EU 45', 45, 36),
  ('footwear_eu', 'EU 46', 46, 37),
  ('free_size', 'Free Size', 0, 99)
ON CONFLICT (domain_type, size_label) DO NOTHING;

-- Seed Core System Modules Inventory
INSERT INTO dw_system_modules (module_key, module_name, category) VALUES
  ('ecommerce',   'Main Ecommerce Website',         'storefront'),
  ('admin',       'Admin Dashboard & ERP',          'operations'),
  ('pos_desktop', 'Desktop POS Application',        'retail'),
  ('mobile_admin','Mobile Admin & Staff App',       'mobile'),
  ('support',     'Customer Support Portal',        'service'),
  ('email',       'Email & Marketing Portal',       'marketing'),
  ('shipment',    'Shipment & Warehouse Portal',    'logistics'),
  ('seller',      'Seller Marketplace Portal',      'marketplace'),
  ('messaging',   'Internal & Social Messaging',    'communication'),
  ('whatsapp',    'WhatsApp Integration & Chatbot', 'communication'),
  ('id_cards',    'Employee ID Card & QR System',   'hr'),
  ('emp_benefits','Employee 20% Privilege Program', 'hr')
ON CONFLICT (module_key) DO NOTHING;
