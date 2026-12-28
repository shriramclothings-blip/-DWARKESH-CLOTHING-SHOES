-- ═══════════════════════════════════════════════════════════════════════════════
-- DWARKESH CLOTHING & SHOES — Enterprise Footwear Department,
-- International Size Matrix, Size Guides & Hybrid Outfit Recommendation Upgrade
-- Migration: 20261228_footwear_and_outfit_engine.sql
-- SAFE & IDEMPOTENT: Zero drops/truncates; preserves all clothing data & history.
-- ═══════════════════════════════════════════════════════════════════════════════

-- ── 1. Extend existing unified tables non-destructively ───────────────────────

ALTER TABLE src_categories
  ADD COLUMN IF NOT EXISTS department       VARCHAR(30) DEFAULT 'clothing',
  ADD COLUMN IF NOT EXISTS parent_id        INTEGER REFERENCES src_categories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS footwear_group   VARCHAR(30),
  ADD COLUMN IF NOT EXISTS description      TEXT,
  ADD COLUMN IF NOT EXISTS seo_title        VARCHAR(180),
  ADD COLUMN IF NOT EXISTS seo_description  TEXT;

CREATE INDEX IF NOT EXISTS idx_src_categories_department ON src_categories(department);
CREATE INDEX IF NOT EXISTS idx_src_categories_parent ON src_categories(parent_id);

ALTER TABLE src_products
  ADD COLUMN IF NOT EXISTS product_type             VARCHAR(30) DEFAULT 'clothing',
  ADD COLUMN IF NOT EXISTS department               VARCHAR(30) DEFAULT 'clothing',
  ADD COLUMN IF NOT EXISTS footwear_size_system     VARCHAR(24),
  ADD COLUMN IF NOT EXISTS footwear_size_chart_id   INTEGER;

CREATE INDEX IF NOT EXISTS idx_src_products_type_dept ON src_products(product_type, department);

ALTER TABLE src_product_variants
  ADD COLUMN IF NOT EXISTS size_ind           VARCHAR(16),
  ADD COLUMN IF NOT EXISTS size_uk            VARCHAR(16),
  ADD COLUMN IF NOT EXISTS size_us            VARCHAR(16),
  ADD COLUMN IF NOT EXISTS size_eu            VARCHAR(16),
  ADD COLUMN IF NOT EXISTS size_cm            DECIMAL(5,2),
  ADD COLUMN IF NOT EXISTS manufacturer_size  VARCHAR(32),
  ADD COLUMN IF NOT EXISTS is_half_size       BOOLEAN DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_src_variants_fw_ind ON src_product_variants(size_ind) WHERE size_ind IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_src_variants_fw_uk  ON src_product_variants(size_uk)  WHERE size_uk IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_src_variants_fw_eu  ON src_product_variants(size_eu)  WHERE size_eu IS NOT NULL;

-- Extend src_recommendation_config for 9-signal hybrid outfit scoring
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='src_recommendation_config') THEN
    ALTER TABLE src_recommendation_config
      ADD COLUMN IF NOT EXISTS weight_inventory   INTEGER DEFAULT 5,
      ADD COLUMN IF NOT EXISTS weight_popularity  INTEGER DEFAULT 5,
      ADD COLUMN IF NOT EXISTS weight_price       INTEGER DEFAULT 5,
      ADD COLUMN IF NOT EXISTS weight_season      INTEGER DEFAULT 5;
  END IF;
END $$;

-- ── 2. Footwear Size Systems & International Conversion Engine ────────────────

CREATE TABLE IF NOT EXISTS dw_footwear_size_systems (
  id           SERIAL PRIMARY KEY,
  code         VARCHAR(24) UNIQUE NOT NULL,
  label        VARCHAR(60) NOT NULL,
  region       VARCHAR(60),
  unit         VARCHAR(16) DEFAULT 'size',
  description  TEXT,
  is_active    BOOLEAN DEFAULT TRUE,
  sort_order   INTEGER DEFAULT 0,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO dw_footwear_size_systems (code, label, region, unit, description, sort_order) VALUES
  ('IND',        'India (IND)',       'India',             'size', 'Standard Indian retail footwear sizing (closely aligned with UK)', 1),
  ('UK',         'UK',                'United Kingdom',    'size', 'Standard UK sizing system', 2),
  ('US_MEN',     'US Men''s',         'United States',     'size', 'US Men''s numeric shoe sizing', 3),
  ('US_WOMEN',   'US Women''s',       'United States',     'size', 'US Women''s numeric shoe sizing', 4),
  ('EU',         'EU',                'Europe',            'size', 'European (Paris point) footwear sizing', 5),
  ('JP_CM',      'Japan (CM)',        'Japan / Foot Length','cm',  'Foot length in centimetres (JP)', 6),
  ('MONDOPOINT', 'Mondopoint (mm)',   'International ISO', 'mm',   'ISO 9407 foot length in millimetres (manufacturer-supplied)', 7)
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS dw_footwear_size_charts (
  id                 SERIAL PRIMARY KEY,
  code               VARCHAR(64) UNIQUE NOT NULL,
  name               VARCHAR(140) NOT NULL,
  gender             VARCHAR(20) DEFAULT 'unisex',
  category_slug      VARCHAR(100),
  manufacturer_name  VARCHAR(120),
  default_system     VARCHAR(24) DEFAULT 'IND',
  supports_half_sizes BOOLEAN DEFAULT FALSE,
  is_default         BOOLEAN DEFAULT FALSE,
  fit_note           TEXT,
  disclaimer         TEXT DEFAULT 'Sizing is an approximate reference and varies by brand, manufacturer, last shape, and material. Measure both feet and use the larger foot length against this product chart.',
  is_active          BOOLEAN DEFAULT TRUE,
  created_at         TIMESTAMPTZ DEFAULT NOW(),
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_footwear_size_chart_entries (
  id             SERIAL PRIMARY KEY,
  chart_id       INTEGER NOT NULL REFERENCES dw_footwear_size_charts(id) ON DELETE CASCADE,
  size_ind       VARCHAR(16) NOT NULL,
  size_uk        VARCHAR(16),
  size_us_men    VARCHAR(16),
  size_us_women  VARCHAR(16),
  size_eu        VARCHAR(20),
  size_cm        DECIMAL(5,2),
  mondopoint_mm  INTEGER,
  foot_length_cm DECIMAL(5,2),
  foot_length_in DECIMAL(5,2),
  is_half_size   BOOLEAN DEFAULT FALSE,
  is_override    BOOLEAN DEFAULT FALSE,
  sort_order     INTEGER DEFAULT 0,
  UNIQUE(chart_id, size_ind)
);

CREATE INDEX IF NOT EXISTS idx_dw_fw_chart_entries_chart ON dw_footwear_size_chart_entries(chart_id, sort_order);

CREATE TABLE IF NOT EXISTS dw_footwear_size_conversions (
  id                SERIAL PRIMARY KEY,
  gender            VARCHAR(20) DEFAULT 'unisex',
  manufacturer_name VARCHAR(120),
  size_ind          VARCHAR(16) NOT NULL,
  size_uk           VARCHAR(16),
  size_us_men       VARCHAR(16),
  size_us_women     VARCHAR(16),
  size_eu           VARCHAR(20),
  foot_length_cm    DECIMAL(5,2) NOT NULL,
  mondopoint_mm     INTEGER,
  is_half_size      BOOLEAN DEFAULT FALSE,
  notes             TEXT,
  is_override       BOOLEAN DEFAULT FALSE,
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_dw_fw_conv_key
  ON dw_footwear_size_conversions (gender, COALESCE(manufacturer_name, ''), size_ind);

-- ── 3. Footwear Attributes & Product Details ──────────────────────────────────

CREATE TABLE IF NOT EXISTS dw_footwear_attributes (
  id           SERIAL PRIMARY KEY,
  attr_key     VARCHAR(50) UNIQUE NOT NULL,
  label        VARCHAR(80) NOT NULL,
  input_type   VARCHAR(24) DEFAULT 'select',
  applies_to   JSONB DEFAULT '["all"]'::jsonb,
  is_filterable BOOLEAN DEFAULT TRUE,
  sort_order   INTEGER DEFAULT 0,
  is_active    BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS dw_footwear_attribute_values (
  id            SERIAL PRIMARY KEY,
  attribute_id  INTEGER NOT NULL REFERENCES dw_footwear_attributes(id) ON DELETE CASCADE,
  value         VARCHAR(80) NOT NULL,
  label         VARCHAR(100) NOT NULL,
  sort_order    INTEGER DEFAULT 0,
  is_active     BOOLEAN DEFAULT TRUE,
  UNIQUE(attribute_id, value)
);

CREATE TABLE IF NOT EXISTS dw_footwear_product_details (
  id                  SERIAL PRIMARY KEY,
  product_id          INTEGER UNIQUE NOT NULL REFERENCES src_products(id) ON DELETE CASCADE,
  brand_name          VARCHAR(120),
  manufacturer_name   VARCHAR(140),
  footwear_group      VARCHAR(30) DEFAULT 'unisex',
  material            VARCHAR(80),
  upper_material      VARCHAR(80),
  sole_material       VARCHAR(80),
  insole_material     VARCHAR(80),
  lining_material     VARCHAR(80),
  closure_type        VARCHAR(60),
  toe_shape           VARCHAR(60),
  heel_type           VARCHAR(60),
  heel_height_cm      DECIMAL(4,1),
  shoe_width          VARCHAR(40) DEFAULT 'Regular',
  fit_type            VARCHAR(40) DEFAULT 'True to Size',
  sport_category      VARCHAR(60),
  occasion            VARCHAR(60),
  season              VARCHAR(40) DEFAULT 'All Season',
  arch_support        VARCHAR(40),
  cushioning          VARCHAR(60),
  water_resistant     BOOLEAN DEFAULT FALSE,
  weight_grams_pair   INTEGER,
  care_instructions   TEXT,
  country_of_origin   VARCHAR(60) DEFAULT 'India',
  size_chart_id       INTEGER REFERENCES dw_footwear_size_charts(id) ON DELETE SET NULL,
  default_size_system VARCHAR(24) DEFAULT 'IND',
  supports_half_sizes BOOLEAN DEFAULT FALSE,
  dynamic_specs       JSONB DEFAULT '{}'::jsonb,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dw_fw_details_group ON dw_footwear_product_details(footwear_group);
CREATE INDEX IF NOT EXISTS idx_dw_fw_details_occasion ON dw_footwear_product_details(occasion);
CREATE INDEX IF NOT EXISTS idx_dw_fw_details_material ON dw_footwear_product_details(material);
CREATE INDEX IF NOT EXISTS idx_dw_fw_details_chart ON dw_footwear_product_details(size_chart_id);

-- ── 4. Measurement Guides & Opt-In Customer Foot Measurements ─────────────────

CREATE TABLE IF NOT EXISTS dw_footwear_measurement_guides (
  id          SERIAL PRIMARY KEY,
  code        VARCHAR(64) UNIQUE NOT NULL,
  title       VARCHAR(160) NOT NULL,
  steps_json  JSONB NOT NULL,
  tips_json   JSONB DEFAULT '[]'::jsonb,
  disclaimer  TEXT NOT NULL,
  is_active   BOOLEAN DEFAULT TRUE,
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dw_customer_foot_measurements (
  id               SERIAL PRIMARY KEY,
  user_id          INTEGER NOT NULL REFERENCES src_users(id) ON DELETE CASCADE,
  profile_label    VARCHAR(80) DEFAULT 'My Foot Size',
  gender           VARCHAR(20) DEFAULT 'men',
  left_foot_cm     DECIMAL(5,2),
  right_foot_cm    DECIMAL(5,2),
  effective_cm     DECIMAL(5,2) NOT NULL,
  preferred_system VARCHAR(24) DEFAULT 'IND',
  recommended_size VARCHAR(16),
  width_preference VARCHAR(40) DEFAULT 'Regular',
  consent_saved    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dw_cust_foot_user ON dw_customer_foot_measurements(user_id);

-- ── 5. Outfit & Recommendation Attribution Extensions ─────────────────────────

CREATE TABLE IF NOT EXISTS dw_outfit_feedback_events (
  id                BIGSERIAL PRIMARY KEY,
  event_type        VARCHAR(40) NOT NULL,
  user_id           INTEGER REFERENCES src_users(id) ON DELETE SET NULL,
  session_id        VARCHAR(120),
  source_product_id INTEGER REFERENCES src_products(id) ON DELETE SET NULL,
  combo_id          INTEGER,
  items_json        JSONB DEFAULT '[]'::jsonb,
  total_price       DECIMAL(14,2) DEFAULT 0,
  metadata          JSONB DEFAULT '{}'::jsonb,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dw_outfit_fb_type ON dw_outfit_feedback_events(event_type, created_at DESC);

-- ── 6. Seed Footwear Attributes & Values ──────────────────────────────────────

INSERT INTO dw_footwear_attributes (attr_key, label, input_type, applies_to, is_filterable, sort_order) VALUES
  ('upper_material', 'Upper Material',  'select', '["all"]', TRUE, 1),
  ('sole_material',  'Sole Material',   'select', '["all"]', TRUE, 2),
  ('closure_type',   'Closure Type',    'select', '["all"]', TRUE, 3),
  ('toe_shape',      'Toe Shape',       'select', '["all"]', TRUE, 4),
  ('heel_type',      'Heel Type',       'select', '["women","heels","boots"]', TRUE, 5),
  ('shoe_width',     'Shoe Width',      'select', '["all"]', TRUE, 6),
  ('fit_type',       'Fit Type',        'select', '["all"]', TRUE, 7),
  ('sport_category', 'Sport Category',  'select', '["sports","specialized"]', TRUE, 8),
  ('occasion',       'Occasion',        'select', '["all"]', TRUE, 9)
ON CONFLICT (attr_key) DO NOTHING;

DO $$
DECLARE
  aid INTEGER;
BEGIN
  SELECT id INTO aid FROM dw_footwear_attributes WHERE attr_key='upper_material';
  INSERT INTO dw_footwear_attribute_values (attribute_id, value, label, sort_order) VALUES
    (aid,'genuine-leather','Genuine Leather',1),(aid,'synthetic-leather','Synthetic / Vegan Leather',2),
    (aid,'suede','Suede',3),(aid,'mesh','Breathable Mesh',4),(aid,'canvas','Canvas',5),
    (aid,'knit','Engineered Knit',6),(aid,'eva-rubber','EVA / Rubber',7),(aid,'velvet-silk','Velvet / Embroidered Silk',8)
  ON CONFLICT (attribute_id, value) DO NOTHING;

  SELECT id INTO aid FROM dw_footwear_attributes WHERE attr_key='sole_material';
  INSERT INTO dw_footwear_attribute_values (attribute_id, value, label, sort_order) VALUES
    (aid,'rubber','Rubber',1),(aid,'eva','EVA Lightweight',2),(aid,'tpr','TPR',3),
    (aid,'pu','PU',4),(aid,'tpu','TPU Performance',5),(aid,'leather','Leather Sole',6),(aid,'phylon','Phylon',7)
  ON CONFLICT (attribute_id, value) DO NOTHING;

  SELECT id INTO aid FROM dw_footwear_attributes WHERE attr_key='closure_type';
  INSERT INTO dw_footwear_attribute_values (attribute_id, value, label, sort_order) VALUES
    (aid,'lace-up','Lace-Up',1),(aid,'slip-on','Slip-On',2),(aid,'velcro','Velcro / Hook & Loop',3),
    (aid,'buckle','Buckle / Strap',4),(aid,'zip','Side Zip',5),(aid,'open-back','Open Back / Slide',6)
  ON CONFLICT (attribute_id, value) DO NOTHING;

  SELECT id INTO aid FROM dw_footwear_attributes WHERE attr_key='toe_shape';
  INSERT INTO dw_footwear_attribute_values (attribute_id, value, label, sort_order) VALUES
    (aid,'round','Round Toe',1),(aid,'almond','Almond Toe',2),(aid,'pointed','Pointed Toe',3),
    (aid,'square','Square Toe',4),(aid,'open','Open Toe',5),(aid,'peep','Peep Toe',6)
  ON CONFLICT (attribute_id, value) DO NOTHING;

  SELECT id INTO aid FROM dw_footwear_attributes WHERE attr_key='heel_type';
  INSERT INTO dw_footwear_attribute_values (attribute_id, value, label, sort_order) VALUES
    (aid,'flat','Flat',1),(aid,'block','Block Heel',2),(aid,'stiletto','Stiletto / High Heel',3),
    (aid,'kitten','Kitten Heel',4),(aid,'wedge','Wedge Heel',5),(aid,'platform','Platform',6),(aid,'cuban','Cuban / Boot Heel',7)
  ON CONFLICT (attribute_id, value) DO NOTHING;

  SELECT id INTO aid FROM dw_footwear_attributes WHERE attr_key='shoe_width';
  INSERT INTO dw_footwear_attribute_values (attribute_id, value, label, sort_order) VALUES
    (aid,'narrow','Narrow',1),(aid,'regular','Regular',2),(aid,'wide','Wide',3),(aid,'extra-wide','Extra Wide',4)
  ON CONFLICT (attribute_id, value) DO NOTHING;

  SELECT id INTO aid FROM dw_footwear_attributes WHERE attr_key='fit_type';
  INSERT INTO dw_footwear_attribute_values (attribute_id, value, label, sort_order) VALUES
    (aid,'true-to-size','True to Size',1),(aid,'runs-small','Runs Small (Size Up)',2),(aid,'runs-large','Runs Large (Size Down)',3)
  ON CONFLICT (attribute_id, value) DO NOTHING;

  SELECT id INTO aid FROM dw_footwear_attributes WHERE attr_key='sport_category';
  INSERT INTO dw_footwear_attribute_values (attribute_id, value, label, sort_order) VALUES
    (aid,'running','Running',1),(aid,'walking','Walking',2),(aid,'gym-training','Gym & Training',3),
    (aid,'cricket','Cricket',4),(aid,'football','Football',5),(aid,'basketball','Basketball',6),
    (aid,'hiking-trekking','Hiking & Trekking',7),(aid,'cycling','Cycling',8)
  ON CONFLICT (attribute_id, value) DO NOTHING;

  SELECT id INTO aid FROM dw_footwear_attributes WHERE attr_key='occasion';
  INSERT INTO dw_footwear_attribute_values (attribute_id, value, label, sort_order) VALUES
    (aid,'casual','Casual',1),(aid,'formal','Formal / Office',2),(aid,'sports','Sports / Active',3),
    (aid,'party','Party / Evening',4),(aid,'ethnic-wedding','Ethnic / Wedding',5),(aid,'outdoor','Outdoor / Travel',6),(aid,'daily','Daily Wear',7)
  ON CONFLICT (attribute_id, value) DO NOTHING;
END $$;

-- ── 7. Seed International Size Conversion Reference (Whole + Half Sizes) ──────

INSERT INTO dw_footwear_size_conversions
  (gender, manufacturer_name, size_ind, size_uk, size_us_men, size_us_women, size_eu, foot_length_cm, mondopoint_mm, is_half_size, notes)
VALUES
  ('unisex', NULL, '3',    '3',    '4',    '5',    '36',    22.0, 220, FALSE, 'Standard reference'),
  ('unisex', NULL, '3.5',  '3.5',  '4.5',  '5.5',  '36.5',  22.5, 225, TRUE,  'Half size reference'),
  ('unisex', NULL, '4',    '4',    '5',    '6',    '37',    23.0, 230, FALSE, 'Standard reference'),
  ('unisex', NULL, '4.5',  '4.5',  '5.5',  '6.5',  '37.5',  23.3, 233, TRUE,  'Half size reference'),
  ('unisex', NULL, '5',    '5',    '6',    '7',    '38',    23.5, 235, FALSE, 'Standard reference'),
  ('unisex', NULL, '5.5',  '5.5',  '6.5',  '7.5',  '38.5',  24.0, 240, TRUE,  'Half size reference'),
  ('unisex', NULL, '6',    '6',    '7',    '8',    '39',    24.5, 245, FALSE, 'Standard reference'),
  ('unisex', NULL, '6.5',  '6.5',  '7.5',  '8.5',  '39.5',  24.8, 248, TRUE,  'Half size reference'),
  ('unisex', NULL, '7',    '7',    '8',    '9',    '40',    25.0, 250, FALSE, 'Standard reference'),
  ('unisex', NULL, '7.5',  '7.5',  '8.5',  '9.5',  '40.5',  25.5, 255, TRUE,  'Half size reference'),
  ('unisex', NULL, '8',    '8',    '9',    '10',   '41-42', 26.0, 260, FALSE, 'Standard reference'),
  ('unisex', NULL, '8.5',  '8.5',  '9.5',  '10.5', '42',    26.5, 265, TRUE,  'Half size reference'),
  ('unisex', NULL, '9',    '9',    '10',   '11',   '42-43', 27.0, 270, FALSE, 'Standard reference'),
  ('unisex', NULL, '9.5',  '9.5',  '10.5', '11.5', '43',    27.5, 275, TRUE,  'Half size reference'),
  ('unisex', NULL, '10',   '10',   '11',   '12',   '44',    28.0, 280, FALSE, 'Standard reference'),
  ('unisex', NULL, '10.5', '10.5', '11.5', '12.5', '44.5',  28.5, 285, TRUE,  'Half size reference'),
  ('unisex', NULL, '11',   '11',   '12',   '13',   '45',    29.0, 290, FALSE, 'Standard reference'),
  ('unisex', NULL, '11.5', '11.5', '12.5', '13.5', '45.5',  29.5, 295, TRUE,  'Half size reference'),
  ('unisex', NULL, '12',   '12',   '13',   '14',   '46',    30.0, 300, FALSE, 'Standard reference')
ON CONFLICT (gender, COALESCE(manufacturer_name, ''), size_ind) DO NOTHING;

-- ── 8. Seed Default Footwear Size Charts & Entries ────────────────────────────

INSERT INTO dw_footwear_size_charts (code, name, gender, category_slug, default_system, supports_half_sizes, is_default, fit_note) VALUES
  ('dwk-men-standard',   'Dwarkesh Men''s Footwear Standard (IND / UK / US / EU)',       'men',    NULL,           'IND', FALSE, TRUE,  'Standard Indian/UK men''s sizing. Between sizes? Choose the next half or full size for thicker socks.'),
  ('dwk-men-athletic',   'Dwarkesh Men''s Sports & Sneakers (with Half Sizes)',          'men',    'sneakers',     'IND', TRUE,  FALSE, 'Athletic last with snug midfoot hold; half sizes available where manufactured.'),
  ('dwk-women-standard', 'Dwarkesh Women''s Footwear Standard (IND / UK / US W / EU)',   'women',  NULL,           'IND', FALSE, TRUE,  'Standard women''s sizing across heels, flats, juttis & sandals. For pointed heels, consider +0.5 size.'),
  ('dwk-unisex-std',     'Dwarkesh Unisex Casual & Sports Footwear Chart',               'unisex', NULL,           'IND', TRUE,  TRUE,  'Unisex reference chart mapping IND/UK to both US Men''s & US Women''s.')
ON CONFLICT (code) DO NOTHING;

DO $$
DECLARE
  cid_men INTEGER;
  cid_ath INTEGER;
  cid_wom INTEGER;
  cid_uni INTEGER;
BEGIN
  SELECT id INTO cid_men FROM dw_footwear_size_charts WHERE code='dwk-men-standard';
  SELECT id INTO cid_ath FROM dw_footwear_size_charts WHERE code='dwk-men-athletic';
  SELECT id INTO cid_wom FROM dw_footwear_size_charts WHERE code='dwk-women-standard';
  SELECT id INTO cid_uni FROM dw_footwear_size_charts WHERE code='dwk-unisex-std';

  INSERT INTO dw_footwear_size_chart_entries (chart_id, size_ind, size_uk, size_us_men, size_us_women, size_eu, size_cm, mondopoint_mm, foot_length_cm, foot_length_in, is_half_size, sort_order) VALUES
    (cid_men,'6','6','7','8','39',24.5,245,24.5,9.6,FALSE,1),
    (cid_men,'7','7','8','9','40',25.0,250,25.0,9.8,FALSE,2),
    (cid_men,'8','8','9','10','41-42',26.0,260,26.0,10.2,FALSE,3),
    (cid_men,'9','9','10','11','42-43',27.0,270,27.0,10.6,FALSE,4),
    (cid_men,'10','10','11','12','44',28.0,280,28.0,11.0,FALSE,5),
    (cid_men,'11','11','12','13','45',29.0,290,29.0,11.4,FALSE,6),
    (cid_men,'12','12','13','14','46',30.0,300,30.0,11.8,FALSE,7)
  ON CONFLICT (chart_id, size_ind) DO NOTHING;

  INSERT INTO dw_footwear_size_chart_entries (chart_id, size_ind, size_uk, size_us_men, size_us_women, size_eu, size_cm, mondopoint_mm, foot_length_cm, foot_length_in, is_half_size, sort_order) VALUES
    (cid_ath,'6','6','7','8','39',24.5,245,24.5,9.6,FALSE,1),
    (cid_ath,'6.5','6.5','7.5','8.5','39.5',24.8,248,24.8,9.8,TRUE,2),
    (cid_ath,'7','7','8','9','40',25.0,250,25.0,9.8,FALSE,3),
    (cid_ath,'7.5','7.5','8.5','9.5','40.5',25.5,255,25.5,10.0,TRUE,4),
    (cid_ath,'8','8','9','10','41-42',26.0,260,26.0,10.2,FALSE,5),
    (cid_ath,'8.5','8.5','9.5','10.5','42',26.5,265,26.5,10.4,TRUE,6),
    (cid_ath,'9','9','10','11','42-43',27.0,270,27.0,10.6,FALSE,7),
    (cid_ath,'9.5','9.5','10.5','11.5','43',27.5,275,27.5,10.8,TRUE,8),
    (cid_ath,'10','10','11','12','44',28.0,280,28.0,11.0,FALSE,9),
    (cid_ath,'10.5','10.5','11.5','12.5','44.5',28.5,285,28.5,11.2,TRUE,10),
    (cid_ath,'11','11','12','13','45',29.0,290,29.0,11.4,FALSE,11)
  ON CONFLICT (chart_id, size_ind) DO NOTHING;

  INSERT INTO dw_footwear_size_chart_entries (chart_id, size_ind, size_uk, size_us_men, size_us_women, size_eu, size_cm, mondopoint_mm, foot_length_cm, foot_length_in, is_half_size, sort_order) VALUES
    (cid_wom,'3','3','4','5','36',22.0,220,22.0,8.7,FALSE,1),
    (cid_wom,'4','4','5','6','37',23.0,230,23.0,9.1,FALSE,2),
    (cid_wom,'5','5','6','7','38',23.5,235,23.5,9.3,FALSE,3),
    (cid_wom,'6','6','7','8','39',24.5,245,24.5,9.6,FALSE,4),
    (cid_wom,'7','7','8','9','40',25.0,250,25.0,9.8,FALSE,5),
    (cid_wom,'8','8','9','10','41-42',26.0,260,26.0,10.2,FALSE,6),
    (cid_wom,'9','9','10','11','42-43',27.0,270,27.0,10.6,FALSE,7)
  ON CONFLICT (chart_id, size_ind) DO NOTHING;

  INSERT INTO dw_footwear_size_chart_entries (chart_id, size_ind, size_uk, size_us_men, size_us_women, size_eu, size_cm, mondopoint_mm, foot_length_cm, foot_length_in, is_half_size, sort_order) VALUES
    (cid_uni,'3','3','4','5','36',22.0,220,22.0,8.7,FALSE,1),
    (cid_uni,'4','4','5','6','37',23.0,230,23.0,9.1,FALSE,2),
    (cid_uni,'5','5','6','7','38',23.5,235,23.5,9.3,FALSE,3),
    (cid_uni,'6','6','7','8','39',24.5,245,24.5,9.6,FALSE,4),
    (cid_uni,'7','7','8','9','40',25.0,250,25.0,9.8,FALSE,5),
    (cid_uni,'7.5','7.5','8.5','9.5','40.5',25.5,255,25.5,10.0,TRUE,6),
    (cid_uni,'8','8','9','10','41-42',26.0,260,26.0,10.2,FALSE,7),
    (cid_uni,'8.5','8.5','9.5','10.5','42',26.5,265,26.5,10.4,TRUE,8),
    (cid_uni,'9','9','10','11','42-43',27.0,270,27.0,10.6,FALSE,9),
    (cid_uni,'9.5','9.5','10.5','11.5','43',27.5,275,27.5,10.8,TRUE,10),
    (cid_uni,'10','10','11','12','44',28.0,280,28.0,11.0,FALSE,11),
    (cid_uni,'11','11','12','13','45',29.0,290,29.0,11.4,FALSE,12),
    (cid_uni,'12','12','13','14','46',30.0,300,30.0,11.8,FALSE,13)
  ON CONFLICT (chart_id, size_ind) DO NOTHING;
END $$;

-- ── 9. Seed Official Foot Measurement Guide ───────────────────────────────────

INSERT INTO dw_footwear_measurement_guides (code, title, steps_json, tips_json, disclaimer) VALUES
  (
    'default-foot-guide',
    'How to Measure Your Foot Length Accurately',
    '[
      {"step":1,"title":"Prepare paper & surface","detail":"Place a blank sheet of A4 paper on a hard, flat floor directly against a straight wall."},
      {"step":2,"title":"Position your heel","detail":"Stand naturally with your heel firmly touching the wall and your weight evenly balanced."},
      {"step":3,"title":"Mark the longest toe","detail":"Hold a pen vertically and mark the tip of your longest toe on the paper."},
      {"step":4,"title":"Measure heel-to-toe","detail":"Use a ruler to measure the straight-line distance from the edge of the paper (heel) to the mark in centimetres."},
      {"step":5,"title":"Repeat for both feet","detail":"Most people have one foot slightly larger than the other — always measure both feet."},
      {"step":6,"title":"Pick the larger foot","detail":"Use the larger measurement to find your size for comfortable, pinch-free fit."},
      {"step":7,"title":"Match the product chart","detail":"Compare your measurement against the selected product''s manufacturer-specific size chart."}
    ]'::jsonb,
    '[
      "Measure your feet in the evening when they are slightly expanded after walking.",
      "Wear the same thickness of socks you plan to wear with the shoes.",
      "For narrow or pointed-toe shoes, or between sizes, consider sizing up by 0.5 size."
    ]'::jsonb,
    'International size conversions are illustrative references only and do not guarantee a perfect fit. Actual sizing may vary by manufacturer, brand, toe shape, width, material, and construction.'
  )
ON CONFLICT (code) DO NOTHING;

-- ── 10. Seed Complete Phase 2 Footwear Category Hierarchy ─────────────────────

INSERT INTO src_categories (name, slug, gender, department, footwear_group, sort_order, is_active, seo_title, seo_description) VALUES
  -- Men's Footwear (21)
  ('Men''s Casual Shoes',      'men-casual-shoes',       'men',    'footwear', 'men', 101, TRUE, 'Men''s Casual Shoes | Dwarkesh Clothing & Shoes', 'Shop comfortable men''s casual shoes in IND/UK/US/EU sizes.'),
  ('Men''s Formal Shoes',      'men-formal-shoes',       'men',    'footwear', 'men', 102, TRUE, 'Men''s Formal Shoes | Dwarkesh Clothing & Shoes', 'Leather & office formal shoes for men.'),
  ('Men''s Sneakers',          'men-sneakers',           'men',    'footwear', 'men', 103, TRUE, 'Men''s Sneakers | Dwarkesh Clothing & Shoes', 'Modern everyday & lifestyle sneakers for men.'),
  ('Men''s Sports Shoes',      'men-sports-shoes',       'men',    'footwear', 'men', 104, TRUE, 'Men''s Sports Shoes | Dwarkesh Clothing & Shoes', 'Breathable performance sports shoes for men.'),
  ('Men''s Running Shoes',     'men-running-shoes',      'men',    'footwear', 'men', 105, TRUE, 'Men''s Running Shoes | Dwarkesh Clothing & Shoes', 'Cushioned running shoes built for comfort & distance.'),
  ('Men''s Walking Shoes',     'men-walking-shoes',      'men',    'footwear', 'men', 106, TRUE, 'Men''s Walking Shoes | Dwarkesh Clothing & Shoes', 'Lightweight daily walking shoes for men.'),
  ('Men''s Loafers',           'men-loafers',            'men',    'footwear', 'men', 107, TRUE, 'Men''s Loafers | Dwarkesh Clothing & Shoes', 'Smart casual & suede loafers for men.'),
  ('Men''s Slip-On Shoes',     'men-slip-on-shoes',      'men',    'footwear', 'men', 108, TRUE, 'Men''s Slip-On Shoes | Dwarkesh Clothing & Shoes', 'Easy slip-on casual & travel shoes.'),
  ('Men''s Derby Shoes',       'men-derby-shoes',        'men',    'footwear', 'men', 109, TRUE, 'Men''s Derby Shoes | Dwarkesh Clothing & Shoes', 'Classic open-laced Derby formal shoes.'),
  ('Men''s Oxford Shoes',      'men-oxford-shoes',       'men',    'footwear', 'men', 110, TRUE, 'Men''s Oxford Shoes | Dwarkesh Clothing & Shoes', 'Timeless closed-laced Oxford shoes.'),
  ('Men''s Brogues',           'men-brogues',            'men',    'footwear', 'men', 111, TRUE, 'Men''s Brogues | Dwarkesh Clothing & Shoes', 'Detailed wingtip & cap-toe brogues.'),
  ('Men''s Boots',             'men-boots',              'men',    'footwear', 'men', 112, TRUE, 'Men''s Boots | Dwarkesh Clothing & Shoes', 'Rugged & smart boots for men.'),
  ('Men''s Chelsea Boots',     'men-chelsea-boots',      'men',    'footwear', 'men', 113, TRUE, 'Men''s Chelsea Boots | Dwarkesh Clothing & Shoes', 'Sleek elastic-panel Chelsea boots.'),
  ('Men''s Ankle Boots',       'men-ankle-boots',        'men',    'footwear', 'men', 114, TRUE, 'Men''s Ankle Boots | Dwarkesh Clothing & Shoes', 'Versatile ankle boots for casual & evening wear.'),
  ('Men''s Sandals',           'men-sandals',            'men',    'footwear', 'men', 115, TRUE, 'Men''s Sandals | Dwarkesh Clothing & Shoes', 'Durable everyday & leather sandals for men.'),
  ('Men''s Slippers',          'men-slippers',           'men',    'footwear', 'men', 116, TRUE, 'Men''s Slippers | Dwarkesh Clothing & Shoes', 'Soft cushioned slippers & sliders.'),
  ('Men''s Flip-Flops',        'men-flip-flops',         'men',    'footwear', 'men', 117, TRUE, 'Men''s Flip-Flops | Dwarkesh Clothing & Shoes', 'Lightweight daily flip-flops.'),
  ('Men''s Ethnic Footwear',   'men-ethnic-footwear',    'men',    'footwear', 'men', 118, TRUE, 'Men''s Ethnic Footwear | Dwarkesh Clothing & Shoes', 'Traditional Indian ethnic footwear for festive occasions.'),
  ('Men''s Mojaris',           'men-mojaris',            'men',    'footwear', 'men', 119, TRUE, 'Men''s Mojaris | Dwarkesh Clothing & Shoes', 'Handcrafted embroidered mojaris for men.'),
  ('Men''s Juttis',            'men-juttis',             'men',    'footwear', 'men', 120, TRUE, 'Men''s Juttis | Dwarkesh Clothing & Shoes', 'Traditional Punjabi juttis for kurta & sherwani.'),
  ('Men''s Wedding Footwear',  'men-wedding-footwear',   'men',    'footwear', 'men', 121, TRUE, 'Men''s Wedding Footwear | Dwarkesh Clothing & Shoes', 'Premium wedding & sherwani footwear.'),

  -- Women's Footwear (22)
  ('Women''s Heels',           'women-heels',            'women',  'footwear', 'women', 201, TRUE, 'Women''s Heels | Dwarkesh Clothing & Shoes', 'Elegant heels for party, office & festive wear.'),
  ('Women''s High Heels',      'women-high-heels',       'women',  'footwear', 'women', 202, TRUE, 'Women''s High Heels | Dwarkesh Clothing & Shoes', 'Statement stilettos & high heels.'),
  ('Women''s Block Heels',     'women-block-heels',      'women',  'footwear', 'women', 203, TRUE, 'Women''s Block Heels | Dwarkesh Clothing & Shoes', 'All-day comfort block heels.'),
  ('Women''s Kitten Heels',    'women-kitten-heels',     'women',  'footwear', 'women', 204, TRUE, 'Women''s Kitten Heels | Dwarkesh Clothing & Shoes', 'Refined low kitten heels.'),
  ('Women''s Wedges',          'women-wedges',           'women',  'footwear', 'women', 205, TRUE, 'Women''s Wedges | Dwarkesh Clothing & Shoes', 'Balanced elevated wedge sandals.'),
  ('Women''s Flats',           'women-flats',            'women',  'footwear', 'women', 206, TRUE, 'Women''s Flats | Dwarkesh Clothing & Shoes', 'Chic everyday flats for women.'),
  ('Women''s Ballerinas',      'women-ballerinas',       'women',  'footwear', 'women', 207, TRUE, 'Women''s Ballerinas | Dwarkesh Clothing & Shoes', 'Soft classic ballerina flats.'),
  ('Women''s Sneakers',        'women-sneakers',         'women',  'footwear', 'women', 208, TRUE, 'Women''s Sneakers | Dwarkesh Clothing & Shoes', 'Stylish sneakers for women.'),
  ('Women''s Casual Shoes',    'women-casual-shoes',     'women',  'footwear', 'women', 209, TRUE, 'Women''s Casual Shoes | Dwarkesh Clothing & Shoes', 'Everyday casual shoes for women.'),
  ('Women''s Formal Shoes',    'women-formal-shoes',     'women',  'footwear', 'women', 210, TRUE, 'Women''s Formal Shoes | Dwarkesh Clothing & Shoes', 'Smart office & formal shoes for women.'),
  ('Women''s Sports Shoes',    'women-sports-shoes',     'women',  'footwear', 'women', 211, TRUE, 'Women''s Sports Shoes | Dwarkesh Clothing & Shoes', 'Athletic & training shoes for women.'),
  ('Women''s Running Shoes',   'women-running-shoes',    'women',  'footwear', 'women', 212, TRUE, 'Women''s Running Shoes | Dwarkesh Clothing & Shoes', 'Lightweight cushioned running shoes for women.'),
  ('Women''s Sandals',         'women-sandals',          'women',  'footwear', 'women', 213, TRUE, 'Women''s Sandals | Dwarkesh Clothing & Shoes', 'Dressy & everyday sandals for women.'),
  ('Women''s Slides',          'women-slides',           'women',  'footwear', 'women', 214, TRUE, 'Women''s Slides | Dwarkesh Clothing & Shoes', 'Comfort slip-on slides for women.'),
  ('Women''s Slippers',        'women-slippers',         'women',  'footwear', 'women', 215, TRUE, 'Women''s Slippers | Dwarkesh Clothing & Shoes', 'Plush indoor & casual slippers.'),
  ('Women''s Flip-Flops',      'women-flip-flops',       'women',  'footwear', 'women', 216, TRUE, 'Women''s Flip-Flops | Dwarkesh Clothing & Shoes', 'Everyday lightweight flip-flops.'),
  ('Women''s Boots',           'women-boots',            'women',  'footwear', 'women', 217, TRUE, 'Women''s Boots | Dwarkesh Clothing & Shoes', 'Seasonal boots for women.'),
  ('Women''s Ankle Boots',     'women-ankle-boots',      'women',  'footwear', 'women', 218, TRUE, 'Women''s Ankle Boots | Dwarkesh Clothing & Shoes', 'Fashion ankle boots for women.'),
  ('Women''s Ethnic Footwear', 'women-ethnic-footwear',  'women',  'footwear', 'women', 219, TRUE, 'Women''s Ethnic Footwear | Dwarkesh Clothing & Shoes', 'Festive ethnic footwear for sarees & kurtis.'),
  ('Women''s Juttis',          'women-juttis',           'women',  'footwear', 'women', 220, TRUE, 'Women''s Juttis | Dwarkesh Clothing & Shoes', 'Embroidered handcrafted juttis for women.'),
  ('Women''s Mojaris',         'women-mojaris',          'women',  'footwear', 'women', 221, TRUE, 'Women''s Mojaris | Dwarkesh Clothing & Shoes', 'Artisanal traditional mojaris.'),
  ('Women''s Wedding Footwear','women-wedding-footwear', 'women',  'footwear', 'women', 222, TRUE, 'Women''s Wedding Footwear | Dwarkesh Clothing & Shoes', 'Bridal & wedding celebration footwear.'),

  -- Unisex Footwear (10)
  ('Unisex Sneakers',          'unisex-sneakers',        'unisex', 'footwear', 'unisex', 301, TRUE, 'Unisex Sneakers | Dwarkesh Clothing & Shoes', 'Minimal & street sneakers for everyone.'),
  ('Unisex Casual Shoes',      'unisex-casual-shoes',    'unisex', 'footwear', 'unisex', 302, TRUE, 'Unisex Casual Shoes | Dwarkesh Clothing & Shoes', 'All-gender casual shoes.'),
  ('Unisex Sports Shoes',      'unisex-sports-shoes',    'unisex', 'footwear', 'unisex', 303, TRUE, 'Unisex Sports Shoes | Dwarkesh Clothing & Shoes', 'Performance sports shoes.'),
  ('Unisex Running Shoes',     'unisex-running-shoes',   'unisex', 'footwear', 'unisex', 304, TRUE, 'Unisex Running Shoes | Dwarkesh Clothing & Shoes', 'Breathable running shoes.'),
  ('Unisex Slides',            'unisex-slides',          'unisex', 'footwear', 'unisex', 305, TRUE, 'Unisex Slides | Dwarkesh Clothing & Shoes', 'Comfort daily slides.'),
  ('Unisex Slippers',          'unisex-slippers',        'unisex', 'footwear', 'unisex', 306, TRUE, 'Unisex Slippers | Dwarkesh Clothing & Shoes', 'Soft daily slippers.'),
  ('Unisex Sandals',           'unisex-sandals',         'unisex', 'footwear', 'unisex', 307, TRUE, 'Unisex Sandals | Dwarkesh Clothing & Shoes', 'Travel & casual sandals.'),
  ('Unisex Flip-Flops',        'unisex-flip-flops',      'unisex', 'footwear', 'unisex', 308, TRUE, 'Unisex Flip-Flops | Dwarkesh Clothing & Shoes', 'Daily comfort flip-flops.'),
  ('Clogs & Comfort Clogs',    'unisex-clogs',           'unisex', 'footwear', 'unisex', 309, TRUE, 'Clogs & Comfort Clogs | Dwarkesh Clothing & Shoes', 'Waterproof Crocs-style comfort clogs.'),
  ('Outdoor Footwear',         'outdoor-footwear',       'unisex', 'footwear', 'unisex', 310, TRUE, 'Outdoor Footwear | Dwarkesh Clothing & Shoes', 'All-terrain outdoor footwear.'),

  -- Specialized Footwear (12)
  ('School Shoes',             'school-shoes',           'unisex', 'footwear', 'specialized', 401, TRUE, 'School Shoes | Dwarkesh Clothing & Shoes', 'Durable uniform school shoes.'),
  ('Work Shoes',               'work-shoes',             'unisex', 'footwear', 'specialized', 402, TRUE, 'Work Shoes | Dwarkesh Clothing & Shoes', 'All-day standing & work shoes.'),
  ('Safety Shoes',             'safety-shoes',           'unisex', 'footwear', 'specialized', 403, TRUE, 'Safety Shoes | Dwarkesh Clothing & Shoes', 'Steel-toe & industrial safety shoes.'),
  ('Hiking Shoes',             'hiking-shoes',           'unisex', 'footwear', 'specialized', 404, TRUE, 'Hiking Shoes | Dwarkesh Clothing & Shoes', 'High-grip trail hiking shoes.'),
  ('Trekking Shoes',           'trekking-shoes',         'unisex', 'footwear', 'specialized', 405, TRUE, 'Trekking Shoes | Dwarkesh Clothing & Shoes', 'Ankle-support mountain trekking boots.'),
  ('Gym Shoes',                'gym-shoes',              'unisex', 'footwear', 'specialized', 406, TRUE, 'Gym Shoes | Dwarkesh Clothing & Shoes', 'Stable flat-base gym & lifting shoes.'),
  ('Basketball Shoes',         'basketball-shoes',       'unisex', 'footwear', 'specialized', 407, TRUE, 'Basketball Shoes | Dwarkesh Clothing & Shoes', 'Ankle-locked court basketball shoes.'),
  ('Football Shoes',           'football-shoes',         'unisex', 'footwear', 'specialized', 408, TRUE, 'Football Shoes | Dwarkesh Clothing & Shoes', 'Studded & turf football boots.'),
  ('Cricket Shoes',            'cricket-shoes',          'unisex', 'footwear', 'specialized', 409, TRUE, 'Cricket Shoes | Dwarkesh Clothing & Shoes', 'Rubber-stud & spike cricket shoes.'),
  ('Cycling Shoes',            'cycling-shoes',          'unisex', 'footwear', 'specialized', 410, TRUE, 'Cycling Shoes | Dwarkesh Clothing & Shoes', 'Stiff-sole road & spin cycling shoes.'),
  ('Rain Shoes',               'rain-shoes',             'unisex', 'footwear', 'specialized', 411, TRUE, 'Rain Shoes | Dwarkesh Clothing & Shoes', 'Waterproof monsoon rain footwear.'),
  ('Winter Boots',             'winter-boots',           'unisex', 'footwear', 'specialized', 412, TRUE, 'Winter Boots | Dwarkesh Clothing & Shoes', 'Insulated thermal winter boots.')
ON CONFLICT (slug) DO UPDATE SET
  department = EXCLUDED.department,
  footwear_group = EXCLUDED.footwear_group,
  seo_title = COALESCE(src_categories.seo_title, EXCLUDED.seo_title),
  seo_description = COALESCE(src_categories.seo_description, EXCLUDED.seo_description);

-- Update hybrid weights on existing recommendation config rows safely
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='src_recommendation_config') THEN
    UPDATE src_recommendation_config
    SET weight_category   = 20,
        weight_colour     = 20,
        weight_occasion   = 15,
        weight_style      = 15,
        weight_preference = 10,
        weight_season     = 5,
        weight_popularity = 5,
        weight_price      = 5,
        weight_inventory  = 5
    WHERE business_id = 1;
  END IF;
END $$;

-- Seed footwear size templates for Admin / POS quick selection
INSERT INTO src_size_templates (name, size_system, category_slug, gender, sizes, default_stock, is_active, sort_order)
SELECT 'Men''s Footwear (IND/UK 6-12)', 'footwear', 'men-sneakers', 'men', '["6","7","8","9","10","11","12"]'::jsonb, 10, TRUE, 30
WHERE NOT EXISTS (SELECT 1 FROM src_size_templates WHERE name = 'Men''s Footwear (IND/UK 6-12)');

INSERT INTO src_size_templates (name, size_system, category_slug, gender, sizes, default_stock, is_active, sort_order)
SELECT 'Men''s Athletic Half Sizes (6-11)', 'footwear', 'men-running-shoes', 'men', '["6","6.5","7","7.5","8","8.5","9","9.5","10","10.5","11"]'::jsonb, 8, TRUE, 31
WHERE NOT EXISTS (SELECT 1 FROM src_size_templates WHERE name = 'Men''s Athletic Half Sizes (6-11)');

INSERT INTO src_size_templates (name, size_system, category_slug, gender, sizes, default_stock, is_active, sort_order)
SELECT 'Women''s Footwear (IND/UK 3-9)', 'footwear', 'women-heels', 'women', '["3","4","5","6","7","8","9"]'::jsonb, 10, TRUE, 32
WHERE NOT EXISTS (SELECT 1 FROM src_size_templates WHERE name = 'Women''s Footwear (IND/UK 3-9)');
