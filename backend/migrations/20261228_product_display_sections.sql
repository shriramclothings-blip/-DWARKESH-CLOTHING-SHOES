-- ═══════════════════════════════════════════════════════════════════════════════
-- DWARKESH CLOTHING & SHOES — Flexible Homepage Section Placement for Products
-- Migration: 20261228_product_display_sections.sql
-- Safe & Idempotent: Backfills existing is_featured / is_trending flags into
-- display_sections JSONB without altering any product data.
-- ═══════════════════════════════════════════════════════════════════════════════

ALTER TABLE src_products
  ADD COLUMN IF NOT EXISTS display_sections JSONB DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_src_products_display_sections
  ON src_products USING GIN (display_sections);

-- Backfill existing featured/trending products seamlessly
UPDATE src_products
SET display_sections = (
  SELECT COALESCE(jsonb_agg(DISTINCT elem), '[]'::jsonb)
  FROM (
    SELECT jsonb_array_elements_text(COALESCE(display_sections, '[]'::jsonb)) AS elem
    UNION
    SELECT 'featured' WHERE is_featured = TRUE
    UNION
    SELECT 'trending' WHERE is_trending = TRUE
    UNION
    SELECT 'footwear_featured' WHERE (product_type = 'footwear' OR department = 'footwear') AND is_featured = TRUE
    UNION
    SELECT 'footwear_trending' WHERE (product_type = 'footwear' OR department = 'footwear') AND is_trending = TRUE
  ) sub
)
WHERE (is_featured = TRUE OR is_trending = TRUE)
  AND (display_sections IS NULL OR display_sections = '[]'::jsonb);
