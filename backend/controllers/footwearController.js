'use strict';

const { pool } = require('../config/db');
const { invalidate } = require('../services/cacheService');
const FootwearSizing = require('../services/FootwearSizingService');

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// ═════════════════════════════════════════════════════════════════════════════
// 1. PUBLIC FOOTWEAR HOMEPAGE, CATEGORIES, PRODUCTS & FILTERS
// ═════════════════════════════════════════════════════════════════════════════

const getFootwearHome = async (_req, res) => {
  try {
    const [catsRes, prodsRes, charts, guide, attrsRes] = await Promise.all([
      pool.query(
        `SELECT id, name, slug, gender, footwear_group, image_url, sort_order, description, seo_title, seo_description
         FROM src_categories
         WHERE department = 'footwear' AND is_active = TRUE
         ORDER BY sort_order ASC, name ASC`
      ),
      pool.query(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug, c.footwear_group,
                d.brand_name, d.upper_material, d.sole_material, d.closure_type, d.heel_type, d.heel_height_cm,
                d.occasion AS fw_occasion, d.sport_category, d.shoe_width, d.fit_type AS fw_fit_type, d.default_size_system,
                (SELECT image_url FROM src_product_images WHERE product_id=p.id AND is_primary=TRUE LIMIT 1) AS primary_image,
                (SELECT COALESCE(json_agg(json_build_object(
                   'id', v.id, 'size', v.size, 'color', v.color, 'color_hex', v.color_hex,
                   'size_ind', v.size_ind, 'size_uk', v.size_uk, 'size_us', v.size_us, 'size_eu', v.size_eu,
                   'size_cm', v.size_cm, 'is_half_size', v.is_half_size, 'stock', v.stock, 'sku', v.sku,
                   'selling_price', v.selling_price, 'mrp', v.mrp
                 ) ORDER BY v.sort_order ASC, v.id ASC), '[]'::json)
                 FROM src_product_variants v WHERE v.product_id=p.id) AS variants,
                (SELECT AVG(rating)::NUMERIC(3,1) FROM src_reviews WHERE product_id=p.id AND is_hidden=FALSE) AS avg_rating,
                (SELECT COUNT(*)::int FROM src_reviews WHERE product_id=p.id AND is_hidden=FALSE) AS review_count
         FROM src_products p
         LEFT JOIN src_categories c ON c.id = p.category_id
         LEFT JOIN dw_footwear_product_details d ON d.product_id = p.id
         WHERE p.deleted_at IS NULL AND p.status = 'approved'
           AND (p.product_type = 'footwear' OR p.department = 'footwear' OR c.department = 'footwear')
         ORDER BY p.is_featured DESC, p.is_trending DESC, p.created_at DESC
         LIMIT 60`
      ),
      FootwearSizing.listSizeCharts({ includeEntries: false }),
      FootwearSizing.getMeasurementGuide(),
      pool.query(
        `SELECT a.attr_key, a.label, a.is_filterable,
                COALESCE(json_agg(json_build_object('value', v.value, 'label', v.label) ORDER BY v.sort_order ASC)
                         FILTER (WHERE v.id IS NOT NULL), '[]'::json) AS values
         FROM dw_footwear_attributes a
         LEFT JOIN dw_footwear_attribute_values v ON v.attribute_id = a.id AND v.is_active = TRUE
         WHERE a.is_active = TRUE
         GROUP BY a.id
         ORDER BY a.sort_order ASC`
      ),
    ]);

    const cats = catsRes.rows;
    const prods = prodsRes.rows.map((p) => {
      const price = Number(p.price || 0);
      const disc = Number(p.discount_percent || 0);
      return {
        ...p,
        effective_price: disc > 0 ? Math.round(price * (1 - disc / 100)) : Math.round(price),
        total_stock: (p.variants || []).reduce((s, v) => s + Number(v.stock || 0), 0),
      };
    });

    const byGroup = {
      men: cats.filter((c) => c.footwear_group === 'men'),
      women: cats.filter((c) => c.footwear_group === 'women'),
      unisex: cats.filter((c) => c.footwear_group === 'unisex'),
      specialized: cats.filter((c) => c.footwear_group === 'specialized'),
    };

    const hasSec = (p, key) => Array.isArray(p.display_sections) && p.display_sections.includes(key);
    const matchCat = (re) => prods.filter((p) => re.test(`${p.category_slug || ''} ${p.fw_occasion || ''} ${p.title || ''}`));
    const prioritized = (key, fallbackList) => {
      const tagged = prods.filter((p) => hasSec(p, key));
      const ids = new Set(tagged.map((p) => p.id));
      return [...tagged, ...fallbackList.filter((p) => !ids.has(p.id))].slice(0, 8);
    };

    res.json({
      seo: {
        title: 'Footwear Collection | Men, Women, Sports & Ethnic | DWARKESH CLOTHING & SHOES',
        description: 'Explore premium Men\'s, Women\'s, Unisex & Specialized footwear with IND, UK, US, EU international sizing, half sizes & complete outfit pairing.',
      },
      categories_by_group: byGroup,
      all_categories: cats,
      collections: {
        featured: prioritized('footwear_featured', prods.filter((p) => p.is_featured)),
        new_arrivals: prioritized('footwear_new', [...prods].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))),
        bestselling: prioritized('bestsellers', [...prods].sort((a, b) => Number(b.views || 0) - Number(a.views || 0))),
        trending: prioritized('footwear_trending', prods.filter((p) => p.is_trending)),
        men: prioritized('men_spotlight', prods.filter((p) => p.gender === 'men' || p.footwear_group === 'men')),
        women: prioritized('women_spotlight', prods.filter((p) => p.gender === 'women' || p.footwear_group === 'women')),
        casual: prioritized('casual_edit', matchCat(/casual|sneaker|loafer|slip-on|flat|ballerina|slide/)),
        formal: prioritized('formal_edit', matchCat(/formal|oxford|derby|brogue|work/)),
        sports: prioritized('sports_edit', matchCat(/sport|running|walking|gym|cricket|football|basketball|cycling/)),
        traditional: prioritized('ethnic_festive', matchCat(/ethnic|mojari|jutti|wedding/)),
        offers: prioritized('offers', prods.filter((p) => Number(p.discount_percent || 0) > 0).sort((a, b) => Number(b.discount_percent) - Number(a.discount_percent))),
      },
      size_charts: charts,
      measurement_guide: guide,
      filters_meta: attrsRes.rows,
      total_footwear_products: prods.length,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const listFootwearCategories = async (req, res) => {
  try {
    const { group, gender, include_inactive } = req.query;
    const conds = [`department = 'footwear'`];
    const params = [];
    if (include_inactive !== '1') conds.push(`is_active = TRUE`);
    if (group) { params.push(String(group).toLowerCase()); conds.push(`LOWER(footwear_group) = $${params.length}`); }
    if (gender) { params.push(String(gender).toLowerCase()); conds.push(`LOWER(gender) = $${params.length}`); }
    const r = await pool.query(
      `SELECT c.*,
              (SELECT COUNT(*)::int FROM src_products p WHERE p.category_id = c.id AND p.deleted_at IS NULL) AS product_count
       FROM src_categories c
       WHERE ${conds.join(' AND ')}
       ORDER BY sort_order ASC, name ASC`,
      params
    );
    res.json({ categories: r.rows });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const listFootwearProducts = async (req, res) => {
  try {
    const {
      gender, group, category, brand, search, color, material, occasion, style,
      heel_type, closure_type, sport_category, size, size_ind, size_uk, size_us, size_eu,
      min_price, max_price, in_stock, sort = 'recommended', page = 1, limit = 24,
    } = req.query;

    const conds = [
      'p.deleted_at IS NULL',
      `p.status = 'approved'`,
      `(p.product_type = 'footwear' OR p.department = 'footwear' OR c.department = 'footwear')`,
    ];
    const params = [];
    const add = (clause, val) => { params.push(val); conds.push(clause.replaceAll('$?', `$${params.length}`)); };

    if (gender && gender !== 'all') add(`LOWER(p.gender) = LOWER($?)`, gender);
    if (group && group !== 'all') add(`LOWER(COALESCE(c.footwear_group, d.footwear_group, '')) = LOWER($?)`, group);
    if (category && category !== 'all') add(`(LOWER(c.slug) = LOWER($?) OR LOWER(c.name) = LOWER($?))`, category);
    if (brand) add(`LOWER(COALESCE(d.brand_name, p.manufacturer, '')) ILIKE LOWER($?)`, `%${brand}%`);
    if (search) add(`(p.title ILIKE $? OR COALESCE(p.description,'') ILIKE $? OR COALESCE(p.product_code,'') ILIKE $?)`, `%${search.trim()}%`);
    if (color) add(`(LOWER(COALESCE(p.primary_colour,'')) ILIKE LOWER($?) OR EXISTS (SELECT 1 FROM src_product_variants vx WHERE vx.product_id=p.id AND LOWER(COALESCE(vx.color,'')) ILIKE LOWER($?)))`, `%${color}%`);
    if (material) add(`(LOWER(COALESCE(d.material,'')) = LOWER($?) OR LOWER(COALESCE(d.upper_material,'')) = LOWER($?))`, material);
    if (occasion) add(`(LOWER(COALESCE(d.occasion,'')) = LOWER($?) OR LOWER(COALESCE(p.occasion,'')) = LOWER($?))`, occasion);
    if (style) add(`LOWER(COALESCE(p.style,'')) = LOWER($?)`, style);
    if (heel_type) add(`LOWER(COALESCE(d.heel_type,'')) = LOWER($?)`, heel_type);
    if (closure_type) add(`LOWER(COALESCE(d.closure_type,'')) = LOWER($?)`, closure_type);
    if (sport_category) add(`LOWER(COALESCE(d.sport_category,'')) = LOWER($?)`, sport_category);
    if (min_price) add(`COALESCE(p.effective_price, p.price) >= $?`, Number(min_price));
    if (max_price) add(`COALESCE(p.effective_price, p.price) <= $?`, Number(max_price));

    if (size) {
      add(`EXISTS (SELECT 1 FROM src_product_variants vx WHERE vx.product_id=p.id AND vx.stock > 0 AND (vx.size=$? OR vx.size_ind=$? OR vx.size_uk=$? OR vx.size_us=$? OR vx.size_eu=$?))`, String(size));
    }
    if (size_ind) add(`EXISTS (SELECT 1 FROM src_product_variants vx WHERE vx.product_id=p.id AND vx.stock > 0 AND (vx.size_ind=$? OR vx.size=$?))`, String(size_ind));
    if (size_uk) add(`EXISTS (SELECT 1 FROM src_product_variants vx WHERE vx.product_id=p.id AND vx.stock > 0 AND (vx.size_uk=$? OR vx.size=$?))`, String(size_uk));
    if (size_us) add(`EXISTS (SELECT 1 FROM src_product_variants vx WHERE vx.product_id=p.id AND vx.stock > 0 AND vx.size_us=$?)`, String(size_us));
    if (size_eu) add(`EXISTS (SELECT 1 FROM src_product_variants vx WHERE vx.product_id=p.id AND vx.stock > 0 AND vx.size_eu ILIKE $?)`, `%${size_eu}%`);
    if (in_stock === '1' || in_stock === 'true') {
      conds.push(`EXISTS (SELECT 1 FROM src_product_variants vx WHERE vx.product_id=p.id AND vx.stock > 0)`);
    }

    const sortMap = {
      recommended: 'p.is_featured DESC, p.is_trending DESC, p.views DESC, p.id DESC',
      newest: 'p.created_at DESC, p.id DESC',
      bestselling: 'p.views DESC, p.id DESC',
      price_asc: 'COALESCE(p.effective_price, p.price) ASC, p.id DESC',
      price_desc: 'COALESCE(p.effective_price, p.price) DESC, p.id DESC',
      rating: 'avg_rating DESC NULLS LAST, p.id DESC',
    };
    const orderBy = sortMap[sort] || sortMap.recommended;
    const lim = Math.min(60, Math.max(1, Number(limit) || 24));
    const pg = Math.max(1, Number(page) || 1);
    const offset = (pg - 1) * lim;

    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM src_products p
       LEFT JOIN src_categories c ON c.id = p.category_id
       LEFT JOIN dw_footwear_product_details d ON d.product_id = p.id
       WHERE ${conds.join(' AND ')}`,
      params
    );

    const rowsRes = await pool.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug, c.footwear_group,
              d.brand_name, d.manufacturer_name, d.material AS fw_material, d.upper_material, d.sole_material,
              d.closure_type, d.toe_shape, d.heel_type, d.heel_height_cm, d.shoe_width, d.fit_type AS fw_fit_type,
              d.sport_category, d.occasion AS fw_occasion, d.default_size_system, d.supports_half_sizes,
              (SELECT image_url FROM src_product_images WHERE product_id=p.id AND is_primary=TRUE LIMIT 1) AS primary_image,
              (SELECT COALESCE(json_agg(json_build_object(
                 'id', v.id, 'size', v.size, 'color', v.color, 'color_hex', v.color_hex,
                 'size_ind', v.size_ind, 'size_uk', v.size_uk, 'size_us', v.size_us, 'size_eu', v.size_eu,
                 'size_cm', v.size_cm, 'is_half_size', v.is_half_size, 'stock', v.stock,
                 'sku', v.sku, 'barcode', v.barcode, 'selling_price', v.selling_price, 'mrp', v.mrp
               ) ORDER BY v.sort_order ASC, v.id ASC), '[]'::json)
               FROM src_product_variants v WHERE v.product_id=p.id) AS variants,
              (SELECT AVG(rating)::NUMERIC(3,1) FROM src_reviews WHERE product_id=p.id AND is_hidden=FALSE) AS avg_rating,
              (SELECT COUNT(*)::int FROM src_reviews WHERE product_id=p.id AND is_hidden=FALSE) AS review_count
       FROM src_products p
       LEFT JOIN src_categories c ON c.id = p.category_id
       LEFT JOIN dw_footwear_product_details d ON d.product_id = p.id
       WHERE ${conds.join(' AND ')}
       ORDER BY ${orderBy}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, lim, offset]
    );

    res.json({
      products: rowsRes.rows,
      total: countRes.rows[0]?.total || 0,
      page: pg,
      limit: lim,
      totalPages: Math.max(1, Math.ceil((countRes.rows[0]?.total || 0) / lim)),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ═════════════════════════════════════════════════════════════════════════════
// 2. SIZE SYSTEMS, CHARTS, GUIDE & INTERACTIVE SIZE FINDER
// ═════════════════════════════════════════════════════════════════════════════

const getSizeSystems = async (_req, res) => {
  try {
    res.json({ size_systems: await FootwearSizing.listSizeSystems() });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getSizeCharts = async (req, res) => {
  try {
    const charts = await FootwearSizing.listSizeCharts({
      gender: req.query.gender || null,
      categorySlug: req.query.category || null,
      includeEntries: req.query.entries !== '0',
    });
    res.json({ size_charts: charts });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getSizeChartDetail = async (req, res) => {
  try {
    const chart = await FootwearSizing.getSizeChartById(Number(req.params.id));
    if (!chart) return res.status(404).json({ message: 'Size chart not found' });
    res.json({ size_chart: chart });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getProductSizeGuideHandler = async (req, res) => {
  try {
    const data = await FootwearSizing.getProductSizeGuide(Number(req.params.id));
    if (!data) return res.status(404).json({ message: 'Product not found' });
    res.json(data);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const runSizeFinder = async (req, res) => {
  try {
    const result = await FootwearSizing.findFootwearSize({
      footLengthCm: req.body?.foot_length_cm,
      footLengthIn: req.body?.foot_length_in,
      gender: req.body?.gender || 'men',
      preferredSystem: req.body?.preferred_system || 'IND',
      chartId: req.body?.chart_id ? Number(req.body.chart_id) : null,
      productId: req.body?.product_id ? Number(req.body.product_id) : null,
    });
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
};

const getAttributes = async (_req, res) => {
  try {
    const r = await pool.query(
      `SELECT a.*,
              COALESCE(json_agg(json_build_object('id', v.id, 'value', v.value, 'label', v.label, 'sort_order', v.sort_order)
                       ORDER BY v.sort_order ASC) FILTER (WHERE v.id IS NOT NULL), '[]'::json) AS values
       FROM dw_footwear_attributes a
       LEFT JOIN dw_footwear_attribute_values v ON v.attribute_id = a.id AND v.is_active = TRUE
       WHERE a.is_active = TRUE
       GROUP BY a.id
       ORDER BY a.sort_order ASC`
    );
    res.json({ attributes: r.rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getMeasurementGuideHandler = async (_req, res) => {
  try {
    res.json({ guide: await FootwearSizing.getMeasurementGuide() });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getConversions = async (req, res) => {
  try {
    const rows = await FootwearSizing.getConversionReference({
      gender: req.query.gender || 'unisex',
      manufacturerName: req.query.manufacturer || null,
    });
    res.json({ conversions: rows, disclaimer: FootwearSizing.FIT_DISCLAIMER });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ═════════════════════════════════════════════════════════════════════════════
// 3. OPT-IN CUSTOMER FOOT MEASUREMENTS (authenticated)
// ═════════════════════════════════════════════════════════════════════════════

const getMyMeasurements = async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT * FROM dw_customer_foot_measurements WHERE user_id = $1 ORDER BY updated_at DESC, id DESC`,
      [req.user.id]
    );
    res.json({ measurements: r.rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const saveMyMeasurement = async (req, res) => {
  try {
    const {
      profile_label = 'My Foot Size',
      gender = 'men',
      left_foot_cm = null,
      right_foot_cm = null,
      preferred_system = 'IND',
      width_preference = 'Regular',
      consent_saved = false,
    } = req.body || {};

    if (consent_saved !== true) {
      return res.status(400).json({ message: 'Explicit customer consent is required before saving foot measurements.' });
    }
    const effective = Math.max(Number(left_foot_cm || 0), Number(right_foot_cm || 0), Number(req.body?.effective_cm || 0));
    if (!effective || effective < 15 || effective > 35) {
      return res.status(400).json({ message: 'Valid foot length in cm (15–35) is required.' });
    }
    const match = await FootwearSizing.findFootwearSize({ footLengthCm: effective, gender, preferredSystem: preferred_system });
    const ins = await pool.query(
      `INSERT INTO dw_customer_foot_measurements
         (user_id, profile_label, gender, left_foot_cm, right_foot_cm, effective_cm, preferred_system, recommended_size, width_preference, consent_saved)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,TRUE)
       RETURNING *`,
      [req.user.id, profile_label, gender, left_foot_cm || null, right_foot_cm || null, effective, preferred_system, match.recommended?.size_ind || null, width_preference]
    );
    res.status(201).json({ measurement: ins.rows[0], recommendation: match });
  } catch (err) { res.status(err.status || 500).json({ message: err.message }); }
};

const deleteMyMeasurement = async (req, res) => {
  try {
    await pool.query(`DELETE FROM dw_customer_foot_measurements WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.id]);
    res.json({ deleted: true });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ═════════════════════════════════════════════════════════════════════════════
// 4. ADMIN MANAGEMENT: CATEGORIES, SIZE CHARTS, FOOTWEAR PRODUCT DETAILS/MATRIX
// ═════════════════════════════════════════════════════════════════════════════

const adminCreateCategory = async (req, res) => {
  try {
    const { name, slug, gender = 'unisex', footwear_group = 'unisex', parent_id = null, image_url = null, sort_order = 500, description = '', seo_title = '', seo_description = '' } = req.body || {};
    if (!name || !String(name).trim()) return res.status(400).json({ message: 'Category name is required' });
    const cleanSlug = slugify(slug || name);
    const ins = await pool.query(
      `INSERT INTO src_categories (name, slug, gender, department, footwear_group, parent_id, image_url, sort_order, is_active, description, seo_title, seo_description)
       VALUES ($1,$2,$3,'footwear',$4,$5,$6,$7,TRUE,$8,$9,$10)
       RETURNING *`,
      [name.trim(), cleanSlug, gender, footwear_group, parent_id || null, image_url || null, Number(sort_order || 500), description || null, seo_title || `${name.trim()} | Dwarkesh Clothing & Shoes`, seo_description || null]
    );
    await invalidate('categories:*').catch(() => {});
    res.status(201).json({ category: ins.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'A category with that slug already exists' });
    res.status(500).json({ message: err.message });
  }
};

const adminUpdateCategory = async (req, res) => {
  try {
    const { name, gender, footwear_group, parent_id, image_url, sort_order, is_active, description, seo_title, seo_description } = req.body || {};
    const r = await pool.query(
      `UPDATE src_categories
       SET name = COALESCE($1, name),
           gender = COALESCE($2, gender),
           footwear_group = COALESCE($3, footwear_group),
           parent_id = COALESCE($4, parent_id),
           image_url = COALESCE($5, image_url),
           sort_order = COALESCE($6, sort_order),
           is_active = COALESCE($7, is_active),
           description = COALESCE($8, description),
           seo_title = COALESCE($9, seo_title),
           seo_description = COALESCE($10, seo_description)
       WHERE id = $11 AND department = 'footwear'
       RETURNING *`,
      [name || null, gender || null, footwear_group || null, parent_id ?? null, image_url ?? null, sort_order ?? null, is_active ?? null, description ?? null, seo_title ?? null, seo_description ?? null, req.params.id]
    );
    if (!r.rows.length) return res.status(404).json({ message: 'Footwear category not found' });
    await invalidate('categories:*').catch(() => {});
    res.json({ category: r.rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const adminDeleteCategory = async (req, res) => {
  try {
    const used = await pool.query(`SELECT COUNT(*)::int AS n FROM src_products WHERE category_id = $1 AND deleted_at IS NULL`, [req.params.id]);
    if (used.rows[0].n > 0) {
      return res.status(409).json({ message: `Cannot delete: ${used.rows[0].n} product(s) still use this category. Disable it instead.` });
    }
    const r = await pool.query(`DELETE FROM src_categories WHERE id = $1 AND department = 'footwear' RETURNING id`, [req.params.id]);
    if (!r.rows.length) return res.status(404).json({ message: 'Footwear category not found' });
    await invalidate('categories:*').catch(() => {});
    res.json({ deleted: true });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const adminUpsertSizeChart = async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      id = null, code, name, gender = 'unisex', category_slug = null, manufacturer_name = null,
      default_system = 'IND', supports_half_sizes = false, is_default = false, fit_note = '',
      disclaimer = FootwearSizing.FIT_DISCLAIMER, entries = [],
    } = req.body || {};
    if (!name || !String(name).trim()) return res.status(400).json({ message: 'Chart name is required' });
    const cleanCode = slugify(code || name);

    await client.query('BEGIN');
    let chartRow;
    if (id) {
      const u = await client.query(
        `UPDATE dw_footwear_size_charts
         SET name=$1, gender=$2, category_slug=$3, manufacturer_name=$4, default_system=$5,
             supports_half_sizes=$6, is_default=$7, fit_note=$8, disclaimer=$9, updated_at=NOW()
         WHERE id=$10 RETURNING *`,
        [name.trim(), gender, category_slug || null, manufacturer_name || null, default_system, Boolean(supports_half_sizes), Boolean(is_default), fit_note || null, disclaimer, Number(id)]
      );
      if (!u.rows.length) throw Object.assign(new Error('Size chart not found'), { status: 404 });
      chartRow = u.rows[0];
    } else {
      const ins = await client.query(
        `INSERT INTO dw_footwear_size_charts (code, name, gender, category_slug, manufacturer_name, default_system, supports_half_sizes, is_default, fit_note, disclaimer)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (code) DO UPDATE SET
           name=EXCLUDED.name, gender=EXCLUDED.gender, category_slug=EXCLUDED.category_slug,
           manufacturer_name=EXCLUDED.manufacturer_name, default_system=EXCLUDED.default_system,
           supports_half_sizes=EXCLUDED.supports_half_sizes, is_default=EXCLUDED.is_default,
           fit_note=EXCLUDED.fit_note, disclaimer=EXCLUDED.disclaimer, updated_at=NOW()
         RETURNING *`,
        [cleanCode, name.trim(), gender, category_slug || null, manufacturer_name || null, default_system, Boolean(supports_half_sizes), Boolean(is_default), fit_note || null, disclaimer]
      );
      chartRow = ins.rows[0];
    }

    if (Array.isArray(entries) && entries.length) {
      await client.query(`DELETE FROM dw_footwear_size_chart_entries WHERE chart_id = $1`, [chartRow.id]);
      let idx = 1;
      for (const e of entries) {
        const sizeInd = String(e.size_ind || '').trim();
        if (!sizeInd) continue;
        const footCm = Number(e.foot_length_cm || e.size_cm || 0) || null;
        await client.query(
          `INSERT INTO dw_footwear_size_chart_entries
             (chart_id, size_ind, size_uk, size_us_men, size_us_women, size_eu, size_cm, mondopoint_mm, foot_length_cm, foot_length_in, is_half_size, is_override, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
          [
            chartRow.id, sizeInd, e.size_uk || sizeInd, e.size_us_men || null, e.size_us_women || null,
            e.size_eu || null, footCm, e.mondopoint_mm || (footCm ? Math.round(footCm * 10) : null),
            footCm, footCm ? Number((footCm / 2.54).toFixed(1)) : null,
            Boolean(e.is_half_size || sizeInd.includes('.')), Boolean(e.is_override), idx++,
          ]
        );
      }
    }

    await client.query('COMMIT');
    res.status(id ? 200 : 201).json({ size_chart: await FootwearSizing.getSizeChartById(chartRow.id) });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    res.status(err.status || 500).json({ message: err.message });
  } finally {
    client.release();
  }
};

const adminDeleteSizeChart = async (req, res) => {
  try {
    await pool.query(`DELETE FROM dw_footwear_size_charts WHERE id = $1`, [req.params.id]);
    res.json({ deleted: true });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

/**
 * Save footwear-specific product attributes + full international size matrix variants
 * (IND/UK/US/EU/CM, half sizes, colour, unique SKU & EAN-13 barcode, stock, pricing).
 */
const adminSaveFootwearProduct = async (req, res) => {
  const productId = Number(req.params.id);
  if (!productId) return res.status(400).json({ message: 'Valid product ID is required' });
  const client = await pool.connect();
  try {
    const { details = {}, variants = null, product_type = 'footwear' } = req.body || {};
    await client.query('BEGIN');

    const pRes = await client.query(`SELECT * FROM src_products WHERE id = $1 AND deleted_at IS NULL LIMIT 1`, [productId]);
    if (!pRes.rows.length) throw Object.assign(new Error('Product not found'), { status: 404 });
    const product = pRes.rows[0];

    await client.query(
      `UPDATE src_products
       SET product_type = $1,
           department = CASE WHEN $1 = 'footwear' THEN 'footwear' ELSE department END,
           size_system = CASE WHEN $1 = 'footwear' THEN 'footwear' ELSE size_system END,
           footwear_size_system = COALESCE($2, footwear_size_system),
           footwear_size_chart_id = COALESCE($3, footwear_size_chart_id),
           updated_at = NOW()
       WHERE id = $4`,
      [product_type, details.default_size_system || 'IND', details.size_chart_id ? Number(details.size_chart_id) : null, productId]
    );

    const dRes = await client.query(
      `INSERT INTO dw_footwear_product_details
         (product_id, brand_name, manufacturer_name, footwear_group, material, upper_material, sole_material,
          insole_material, lining_material, closure_type, toe_shape, heel_type, heel_height_cm, shoe_width,
          fit_type, sport_category, occasion, season, arch_support, cushioning, water_resistant,
          weight_grams_pair, care_instructions, country_of_origin, size_chart_id, default_size_system,
          supports_half_sizes, dynamic_specs, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28::jsonb,NOW())
       ON CONFLICT (product_id) DO UPDATE SET
         brand_name=EXCLUDED.brand_name, manufacturer_name=EXCLUDED.manufacturer_name, footwear_group=EXCLUDED.footwear_group,
         material=EXCLUDED.material, upper_material=EXCLUDED.upper_material, sole_material=EXCLUDED.sole_material,
         insole_material=EXCLUDED.insole_material, lining_material=EXCLUDED.lining_material, closure_type=EXCLUDED.closure_type,
         toe_shape=EXCLUDED.toe_shape, heel_type=EXCLUDED.heel_type, heel_height_cm=EXCLUDED.heel_height_cm,
         shoe_width=EXCLUDED.shoe_width, fit_type=EXCLUDED.fit_type, sport_category=EXCLUDED.sport_category,
         occasion=EXCLUDED.occasion, season=EXCLUDED.season, arch_support=EXCLUDED.arch_support, cushioning=EXCLUDED.cushioning,
         water_resistant=EXCLUDED.water_resistant, weight_grams_pair=EXCLUDED.weight_grams_pair,
         care_instructions=EXCLUDED.care_instructions, country_of_origin=EXCLUDED.country_of_origin,
         size_chart_id=EXCLUDED.size_chart_id, default_size_system=EXCLUDED.default_size_system,
         supports_half_sizes=EXCLUDED.supports_half_sizes, dynamic_specs=EXCLUDED.dynamic_specs, updated_at=NOW()
       RETURNING *`,
      [
        productId,
        details.brand_name || null, details.manufacturer_name || null, details.footwear_group || product.gender || 'unisex',
        details.material || details.upper_material || null, details.upper_material || null, details.sole_material || null,
        details.insole_material || null, details.lining_material || null, details.closure_type || null,
        details.toe_shape || null, details.heel_type || null, details.heel_height_cm ? Number(details.heel_height_cm) : null,
        details.shoe_width || 'Regular', details.fit_type || 'True to Size', details.sport_category || null,
        details.occasion || product.occasion || null, details.season || 'All Season', details.arch_support || null,
        details.cushioning || null, Boolean(details.water_resistant), details.weight_grams_pair ? Number(details.weight_grams_pair) : null,
        details.care_instructions || null, details.country_of_origin || 'India',
        details.size_chart_id ? Number(details.size_chart_id) : null, details.default_size_system || 'IND',
        Boolean(details.supports_half_sizes), JSON.stringify(details.dynamic_specs || {}),
      ]
    );

    const savedVariants = [];
    if (Array.isArray(variants) && variants.length) {
      const seenSkus = new Set();
      const seenBarcodes = new Set();
      let idx = 1;
      for (const v of variants) {
        const sizeInd = String(v.size_ind || v.size || '').trim();
        if (!sizeInd) continue;
        const color = v.color ? String(v.color).trim() : null;
        const sku = String(v.sku || FootwearSizing.generateFootwearSku(product, color || 'STD', sizeInd)).trim().toUpperCase();
        const barcode = String(v.barcode || FootwearSizing.generateFootwearBarcode(productId, idx)).trim();

        if (seenSkus.has(sku)) throw Object.assign(new Error(`Duplicate SKU detected in matrix: ${sku}`), { status: 409 });
        if (seenBarcodes.has(barcode)) throw Object.assign(new Error(`Duplicate barcode detected in matrix: ${barcode}`), { status: 409 });
        seenSkus.add(sku);
        seenBarcodes.add(barcode);

        // Enforce uniqueness against OTHER products
        const dupSku = await client.query(`SELECT id FROM src_product_variants WHERE UPPER(sku)=UPPER($1) AND product_id!=$2 LIMIT 1`, [sku, productId]);
        if (dupSku.rows.length) throw Object.assign(new Error(`SKU "${sku}" already belongs to another product`), { status: 409 });
        const dupBc = await client.query(`SELECT id FROM src_product_variants WHERE barcode=$1 AND product_id!=$2 LIMIT 1`, [barcode, productId]);
        if (dupBc.rows.length) throw Object.assign(new Error(`Barcode "${barcode}" already belongs to another product`), { status: 409 });

        const stock = Math.max(0, Number(v.stock ?? 0));
        const isHalf = Boolean(v.is_half_size || sizeInd.includes('.'));
        const up = await client.query(
          `INSERT INTO src_product_variants
             (product_id, size, color, color_hex, sku, barcode, stock, reserved_stock, mrp, selling_price, discount_percent,
              size_ind, size_uk, size_us, size_eu, size_cm, manufacturer_size, is_half_size, is_available, sort_order, updated_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,NOW())
           ON CONFLICT (product_id, sku) DO NOTHING
           RETURNING *`,
          [
            productId, sizeInd, color, v.color_hex || null, sku, barcode, stock, Number(v.reserved_stock || 0),
            v.mrp != null ? Number(v.mrp) : null, v.selling_price != null ? Number(v.selling_price) : null,
            v.discount_percent != null ? Number(v.discount_percent) : null,
            sizeInd, v.size_uk || sizeInd, v.size_us || null, v.size_eu || null,
            v.size_cm != null ? Number(v.size_cm) : null, v.manufacturer_size || null,
            isHalf, stock > 0, idx++,
          ]
        ).catch(async () => {
          // If unique constraint on (product_id, sku) doesn't exist, upsert by existing sku on same product
          const ex = await client.query(`SELECT id FROM src_product_variants WHERE product_id=$1 AND UPPER(sku)=UPPER($2) LIMIT 1`, [productId, sku]);
          if (ex.rows.length) {
            return client.query(
              `UPDATE src_product_variants
               SET size=$1, color=$2, color_hex=$3, barcode=$4, stock=$5, reserved_stock=$6,
                   mrp=$7, selling_price=$8, discount_percent=$9, size_ind=$10, size_uk=$11,
                   size_us=$12, size_eu=$13, size_cm=$14, manufacturer_size=$15, is_half_size=$16,
                   is_available=$17, sort_order=$18, updated_at=NOW()
               WHERE id=$19 RETURNING *`,
              [sizeInd, color, v.color_hex || null, barcode, stock, Number(v.reserved_stock || 0),
               v.mrp != null ? Number(v.mrp) : null, v.selling_price != null ? Number(v.selling_price) : null,
               v.discount_percent != null ? Number(v.discount_percent) : null,
               sizeInd, v.size_uk || sizeInd, v.size_us || null, v.size_eu || null,
               v.size_cm != null ? Number(v.size_cm) : null, v.manufacturer_size || null,
               isHalf, stock > 0, idx - 1, ex.rows[0].id]
            );
          }
          return client.query(
            `INSERT INTO src_product_variants
               (product_id, size, color, color_hex, sku, barcode, stock, reserved_stock, mrp, selling_price, discount_percent,
                size_ind, size_uk, size_us, size_eu, size_cm, manufacturer_size, is_half_size, is_available, sort_order, updated_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,NOW())
             RETURNING *`,
            [productId, sizeInd, color, v.color_hex || null, sku, barcode, stock, Number(v.reserved_stock || 0),
             v.mrp != null ? Number(v.mrp) : null, v.selling_price != null ? Number(v.selling_price) : null,
             v.discount_percent != null ? Number(v.discount_percent) : null,
             sizeInd, v.size_uk || sizeInd, v.size_us || null, v.size_eu || null,
             v.size_cm != null ? Number(v.size_cm) : null, v.manufacturer_size || null,
             isHalf, stock > 0, idx - 1]
          );
        });
        if (up.rows[0]) savedVariants.push(up.rows[0]);
      }
    }

    await client.query('COMMIT');
    await Promise.all([invalidate('products:*'), invalidate('rec:catalog:*')]).catch(() => {});
    res.json({ ok: true, details: dRes.rows[0], variants: savedVariants });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    res.status(err.status || 500).json({ message: err.message });
  } finally {
    client.release();
  }
};

module.exports = {
  getFootwearHome,
  listFootwearCategories,
  listFootwearProducts,
  getSizeSystems,
  getSizeCharts,
  getSizeChartDetail,
  getProductSizeGuideHandler,
  runSizeFinder,
  getAttributes,
  getMeasurementGuideHandler,
  getConversions,
  getMyMeasurements,
  saveMyMeasurement,
  deleteMyMeasurement,
  adminCreateCategory,
  adminUpdateCategory,
  adminDeleteCategory,
  adminUpsertSizeChart,
  adminDeleteSizeChart,
  adminSaveFootwearProduct,
};
