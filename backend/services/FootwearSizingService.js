'use strict';

/**
 * FootwearSizingService — DWARKESH CLOTHING & SHOES
 * Independent international footwear sizing engine supporting:
 *  - IND, UK, US Men's, US Women's, EU, Japan (CM), Mondopoint (mm)
 *  - Whole & half sizes configurable per product/chart
 *  - Manufacturer-specific & category-specific size chart overrides
 *  - Interactive foot-length Size Finder (with non-guarantee fit disclaimer)
 *  - Footwear variant SKU & EAN-13 barcode generation
 */

const { pool } = require('../config/db');
const { computeEan13 } = require('./SizeManagementService');

const FIT_DISCLAIMER =
  'International size conversions are illustrative references only and do not guarantee a perfect fit. Actual sizing may vary by brand, manufacturer, toe shape, width, material, and construction.';

function formatSizeLabel(variant = {}, preferredSystem = 'IND') {
  const parts = [];
  if (preferredSystem === 'EU' && variant.size_eu) {
    parts.push(`EU ${variant.size_eu}`);
    if (variant.size_uk || variant.size_ind) parts.push(`UK ${variant.size_uk || variant.size_ind}`);
    if (variant.size_us) parts.push(`US ${variant.size_us}`);
  } else if (preferredSystem === 'US_MEN' || preferredSystem === 'US_WOMEN') {
    if (variant.size_us) parts.push(`US ${variant.size_us}`);
    if (variant.size_uk || variant.size_ind) parts.push(`UK ${variant.size_uk || variant.size_ind}`);
    if (variant.size_eu) parts.push(`EU ${variant.size_eu}`);
  } else {
    if (variant.size_uk || variant.size_ind) parts.push(`UK ${variant.size_uk || variant.size_ind}`);
    if (variant.size_us) parts.push(`US ${variant.size_us}`);
    if (variant.size_eu) parts.push(`EU ${variant.size_eu}`);
  }
  const base = parts.length ? parts.join(' / ') : String(variant.size || '');
  return variant.size_cm ? `${base} (${Number(variant.size_cm)} cm)` : base;
}

function generateFootwearSku(product = {}, color = '', sizeInd = '') {
  const prefix = product.product_code
    ? String(product.product_code).trim().toUpperCase()
    : `DWK-FW-${String(product.id || 0).padStart(4, '0')}`;
  const cTok = String(color || 'STD').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 4) || 'STD';
  const sTok = String(sizeInd || '0').trim().toUpperCase().replace(/\./g, 'H').replace(/[^A-Z0-9]+/g, '');
  return `${prefix}-${cTok}-${sTok}`;
}

function generateFootwearBarcode(productId = 1, variantIdx = 0) {
  const pPart = String(productId).padStart(5, '0').slice(-5);
  const sPart = String((variantIdx % 90) + 10);
  const rPart = String(Math.floor(100 + Math.random() * 899));
  return computeEan13(`89${pPart}${sPart}${rPart}`.slice(0, 12));
}

async function listSizeSystems() {
  const r = await pool.query(`SELECT * FROM dw_footwear_size_systems WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC`);
  return r.rows;
}

async function listSizeCharts({ gender = null, categorySlug = null, includeEntries = true } = {}) {
  const conds = ['is_active = TRUE'];
  const params = [];
  if (gender) {
    params.push(String(gender).toLowerCase());
    conds.push(`(LOWER(gender) = $${params.length} OR LOWER(gender) = 'unisex')`);
  }
  if (categorySlug) {
    params.push(String(categorySlug).toLowerCase());
    conds.push(`(LOWER(COALESCE(category_slug,'')) = $${params.length} OR category_slug IS NULL)`);
  }
  const chartsRes = await pool.query(
    `SELECT * FROM dw_footwear_size_charts WHERE ${conds.join(' AND ')} ORDER BY is_default DESC, id ASC`,
    params
  );
  if (!includeEntries || !chartsRes.rows.length) return chartsRes.rows;

  const ids = chartsRes.rows.map((c) => c.id);
  const entriesRes = await pool.query(
    `SELECT * FROM dw_footwear_size_chart_entries WHERE chart_id = ANY($1::int[]) ORDER BY sort_order ASC, id ASC`,
    [ids]
  );
  const map = new Map();
  for (const e of entriesRes.rows) {
    if (!map.has(e.chart_id)) map.set(e.chart_id, []);
    map.get(e.chart_id).push(e);
  }
  return chartsRes.rows.map((c) => ({ ...c, entries: map.get(c.id) || [] }));
}

async function getSizeChartById(chartId) {
  const cRes = await pool.query(`SELECT * FROM dw_footwear_size_charts WHERE id = $1 LIMIT 1`, [chartId]);
  if (!cRes.rows.length) return null;
  const eRes = await pool.query(
    `SELECT * FROM dw_footwear_size_chart_entries WHERE chart_id = $1 ORDER BY sort_order ASC, id ASC`,
    [chartId]
  );
  return { ...cRes.rows[0], entries: eRes.rows };
}

async function getConversionReference({ gender = 'unisex', manufacturerName = null } = {}) {
  const r = await pool.query(
    `SELECT * FROM dw_footwear_size_conversions
     WHERE (LOWER(gender) = LOWER($1) OR LOWER(gender) = 'unisex')
       AND ($2::text IS NULL OR manufacturer_name IS NULL OR LOWER(manufacturer_name) = LOWER($2))
     ORDER BY foot_length_cm ASC, is_override DESC`,
    [gender || 'unisex', manufacturerName || null]
  );
  return r.rows;
}

async function getMeasurementGuide() {
  const r = await pool.query(`SELECT * FROM dw_footwear_measurement_guides WHERE is_active = TRUE ORDER BY id ASC LIMIT 1`);
  return r.rows[0] || {
    code: 'default-foot-guide',
    title: 'How to Measure Your Foot Length Accurately',
    steps_json: [],
    tips_json: [],
    disclaimer: FIT_DISCLAIMER,
  };
}

async function getProductSizeGuide(productId) {
  const pRes = await pool.query(
    `SELECT p.id, p.title, p.gender, p.product_type, p.footwear_size_system, p.footwear_size_chart_id,
            c.slug AS category_slug, c.name AS category_name,
            d.size_chart_id AS detail_chart_id, d.manufacturer_name, d.fit_type, d.shoe_width,
            d.default_size_system, d.supports_half_sizes
     FROM src_products p
     LEFT JOIN src_categories c ON c.id = p.category_id
     LEFT JOIN dw_footwear_product_details d ON d.product_id = p.id
     WHERE p.id = $1 LIMIT 1`,
    [productId]
  );
  if (!pRes.rows.length) return null;
  const prod = pRes.rows[0];

  const chartId = prod.detail_chart_id || prod.footwear_size_chart_id;
  let chart = chartId ? await getSizeChartById(chartId) : null;

  if (!chart) {
    const charts = await listSizeCharts({ gender: prod.gender, categorySlug: prod.category_slug, includeEntries: true });
    chart = charts[0] || null;
  }

  const [guide, systems, variantsRes] = await Promise.all([
    getMeasurementGuide(),
    listSizeSystems(),
    pool.query(
      `SELECT id, size, color, color_hex, size_ind, size_uk, size_us, size_eu, size_cm, manufacturer_size, is_half_size, stock, is_available, sku, barcode
       FROM src_product_variants WHERE product_id = $1 ORDER BY sort_order ASC, id ASC`,
      [productId]
    ),
  ]);

  const preferredSystem = prod.default_size_system || prod.footwear_size_system || chart?.default_system || 'IND';

  return {
    product: {
      id: prod.id,
      title: prod.title,
      gender: prod.gender,
      manufacturer_name: prod.manufacturer_name,
      fit_type: prod.fit_type,
      shoe_width: prod.shoe_width,
      preferred_system: preferredSystem,
      supports_half_sizes: Boolean(prod.supports_half_sizes || chart?.supports_half_sizes),
    },
    size_chart: chart,
    size_systems: systems,
    measurement_guide: guide,
    variants: variantsRes.rows.map((v) => ({ ...v, display_label: formatSizeLabel(v, preferredSystem) })),
    disclaimer: chart?.disclaimer || FIT_DISCLAIMER,
  };
}

/**
 * Interactive Size Finder: matches foot length (cm) against authoritative product chart
 * or configured gender/reference conversion table.
 */
async function findFootwearSize({ footLengthCm, footLengthIn = null, gender = 'men', preferredSystem = 'IND', chartId = null, productId = null } = {}) {
  let lenCm = Number(footLengthCm || 0);
  if ((!lenCm || Number.isNaN(lenCm)) && Number(footLengthIn) > 0) {
    lenCm = Number((Number(footLengthIn) * 2.54).toFixed(1));
  }
  if (!lenCm || lenCm < 15 || lenCm > 35) {
    throw Object.assign(new Error('Please enter a valid foot length between 15 cm and 35 cm (or 5.9 to 13.8 inches).'), { status: 400 });
  }

  let sourceLabel = 'Reference International Chart';
  let entries = [];
  let disclaimer = FIT_DISCLAIMER;

  if (productId) {
    const pg = await getProductSizeGuide(productId);
    if (pg?.size_chart?.entries?.length) {
      entries = pg.size_chart.entries;
      sourceLabel = pg.size_chart.name;
      disclaimer = pg.disclaimer || FIT_DISCLAIMER;
    }
  }
  if (!entries.length && chartId) {
    const ch = await getSizeChartById(chartId);
    if (ch?.entries?.length) {
      entries = ch.entries;
      sourceLabel = ch.name;
      disclaimer = ch.disclaimer || FIT_DISCLAIMER;
    }
  }
  if (!entries.length) {
    const charts = await listSizeCharts({ gender, includeEntries: true });
    if (charts[0]?.entries?.length) {
      entries = charts[0].entries;
      sourceLabel = charts[0].name;
      disclaimer = charts[0].disclaimer || FIT_DISCLAIMER;
    } else {
      entries = await getConversionReference({ gender });
    }
  }

  // Sort by foot length ascending
  const sorted = [...entries]
    .filter((e) => Number(e.foot_length_cm) > 0)
    .sort((a, b) => Number(a.foot_length_cm) - Number(b.foot_length_cm));

  if (!sorted.length) {
    return { recommended: null, alternatives: [], foot_length_cm: lenCm, source: sourceLabel, disclaimer };
  }

  // Pick smallest size whose foot_length_cm >= lenCm (roomy, avoids pinching), else largest available
  let recIdx = sorted.findIndex((e) => Number(e.foot_length_cm) >= lenCm - 0.05);
  let outOfRangeNote = null;
  if (recIdx === -1) {
    recIdx = sorted.length - 1;
    outOfRangeNote = 'Your foot length is slightly above the largest size in this chart; consider wide-fit or larger specialty sizing.';
  } else if (lenCm < Number(sorted[0].foot_length_cm) - 0.6) {
    outOfRangeNote = 'Your foot length is below the smallest size in this chart.';
  }

  const mapEntry = (e) => {
    const preferred =
      preferredSystem === 'EU' ? `EU ${e.size_eu || '-'}`
      : preferredSystem === 'UK' ? `UK ${e.size_uk || e.size_ind}`
      : preferredSystem === 'US_MEN' ? `US ${e.size_us_men || '-'}`
      : preferredSystem === 'US_WOMEN' ? `US ${e.size_us_women || '-'}`
      : preferredSystem === 'JP_CM' ? `${Number(e.foot_length_cm)} cm`
      : preferredSystem === 'MONDOPOINT' ? `${e.mondopoint_mm || Math.round(Number(e.foot_length_cm) * 10)} mm`
      : `IND ${e.size_ind}`;
    return {
      preferred_label: preferred,
      size_ind: e.size_ind,
      size_uk: e.size_uk || e.size_ind,
      size_us_men: e.size_us_men,
      size_us_women: e.size_us_women,
      size_eu: e.size_eu,
      size_cm: Number(e.foot_length_cm),
      mondopoint_mm: e.mondopoint_mm || Math.round(Number(e.foot_length_cm) * 10),
      is_half_size: Boolean(e.is_half_size),
    };
  };

  const recommended = mapEntry(sorted[recIdx]);
  const alternatives = [];
  if (recIdx > 0) alternatives.push({ relation: 'snugger_option', ...mapEntry(sorted[recIdx - 1]) });
  if (recIdx < sorted.length - 1) alternatives.push({ relation: 'roomier_option', ...mapEntry(sorted[recIdx + 1]) });

  return {
    foot_length_cm: lenCm,
    foot_length_in: Number((lenCm / 2.54).toFixed(2)),
    gender,
    preferred_system: preferredSystem,
    source: sourceLabel,
    recommended,
    alternatives,
    note: outOfRangeNote || (lenCm > Number(sorted[recIdx].foot_length_cm) - 0.15 ? 'If between sizes or wearing thick socks, consider the roomier option.' : 'Matched against the authoritative chart for this footwear category.'),
    disclaimer,
  };
}

module.exports = {
  FIT_DISCLAIMER,
  formatSizeLabel,
  generateFootwearSku,
  generateFootwearBarcode,
  listSizeSystems,
  listSizeCharts,
  getSizeChartById,
  getConversionReference,
  getMeasurementGuide,
  getProductSizeGuide,
  findFootwearSize,
};
