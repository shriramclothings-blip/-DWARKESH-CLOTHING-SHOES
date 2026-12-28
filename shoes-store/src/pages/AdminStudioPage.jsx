import { useState, useEffect, useCallback } from 'react';
import {
  Plus, Pencil, Trash2, Upload, X, Check, Search, ShieldCheck,
  Palette, Ruler, Layers, Star, Flame, RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import {
  THEMES, THEME_KEYS, FOOTWEAR_WHOLE_SIZES, FOOTWEAR_ALL_SIZES,
  FOOTWEAR_INTL_MAP, DISPLAY_SECTIONS, COLOUR_SWATCHES, BRAND_NAME, OPERATION_PARTNER,
} from '../config/themes';
import { formatINR, resolveImageUrl, effectivePriceOf } from '../utils/format';

const BLANK_FORM = {
  title: '',
  description: '',
  price: '',
  discount_percent: '',
  gender: 'men',
  category_id: '',
  footwear_size_system: 'IND',
  footwear_size_chart_id: '',
  showcase_theme: 'dwarkesh',
  upper_material: 'Breathable knit',
  sole_material: 'Plushfoam sole',
  closure_type: 'Lace-Up',
  fit_type: 'Regular Fit',
  occasion: 'Casual',
  shoe_width: 'Standard (D)',
  display_sections: ['footwear_featured', 'footwear_new'],
};

const makeVariantRow = (sz, color = '', color_hex = '', gender = 'men') => {
  const ref = FOOTWEAR_INTL_MAP[String(sz)] || null;
  const isWomen = String(gender).toLowerCase() === 'women';
  return {
    size: String(sz),
    color,
    color_hex,
    stock: 10,
    sku: '',
    barcode: '',
    selling_price: '',
    is_available: true,
    size_ind: ref ? String(sz) : undefined,
    size_uk: ref ? String(sz) : undefined,
    size_us: ref ? (isWomen ? ref.us_w : ref.us_m) : undefined,
    size_eu: ref ? ref.eu : undefined,
    size_cm: ref ? ref.cm : undefined,
    is_half_size: /\.5$/.test(String(sz)),
  };
};

export default function AdminStudioPage() {
  const { user, isAdmin, setAuthModalOpen } = useAuth();
  const [tab, setTab] = useState('products'); // 'products' | 'categories'
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [charts, setCharts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Form modal
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK_FORM);
  const [colours, setColours] = useState([]);
  const [customColourName, setCustomColourName] = useState('');
  const [customColourHex, setCustomColourHex] = useState('#0F2A47');
  const [variants, setVariants] = useState(['6', '7', '8', '9', '10', '11'].map((s) => makeVariantRow(s)));
  const [showHalf, setShowHalf] = useState(false);
  const [newFiles, setNewFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [existingImgs, setExistingImgs] = useState([]);
  const [saving, setSaving] = useState(false);

  // Category creator
  const [newCat, setNewCat] = useState({ name: '', footwear_group: 'men', gender: 'men', description: '' });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes, chRes] = await Promise.allSettled([
        api.get('/footwear/products', { params: { limit: 150 } }),
        api.get('/footwear/categories?include_inactive=1'),
        api.get('/footwear/size-charts'),
      ]);
      if (pRes.status === 'fulfilled') setProducts(Array.isArray(pRes.value.data?.products) ? pRes.value.data.products : []);
      if (cRes.status === 'fulfilled') setCategories(Array.isArray(cRes.value.data?.categories) ? cRes.value.data.categories : []);
      if (chRes.status === 'fulfilled') setCharts(Array.isArray(chRes.value.data?.size_charts) ? chRes.value.data.size_charts : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreate = () => {
    setEditing(null);
    setForm(BLANK_FORM);
    setColours([]);
    setShowHalf(false);
    setVariants(['6', '7', '8', '9', '10', '11'].map((s) => makeVariantRow(s)));
    setNewFiles([]);
    setPreviews([]);
    setExistingImgs([]);
    setShowForm(true);
  };

  const openEdit = async (prod) => {
    setEditing(prod);
    setNewFiles([]);
    setPreviews([]);
    try {
      const res = await api.get(`/products/${prod.id}`);
      const d = res.data || prod;
      const spec = d.specifications || {};
      const ds = Array.isArray(d.display_sections) ? d.display_sections : [];
      setForm({
        title: d.title || '',
        description: d.description || '',
        price: d.price || '',
        discount_percent: d.discount_percent || '',
        gender: d.gender || 'men',
        category_id: d.category_id ? String(d.category_id) : '',
        footwear_size_system: d.footwear_size_system || 'IND',
        footwear_size_chart_id: d.footwear_size_chart_id ? String(d.footwear_size_chart_id) : '',
        showcase_theme: spec.showcase_theme || 'dwarkesh',
        upper_material: d.upper_material || spec.upper_material || 'Breathable knit',
        sole_material: d.sole_material || spec.sole_material || 'Plushfoam sole',
        closure_type: d.closure_type || spec.closure_type || 'Lace-Up',
        fit_type: d.fit_type || 'Regular Fit',
        occasion: d.occasion || spec.occasion || 'Casual',
        shoe_width: spec.shoe_width || 'Standard (D)',
        display_sections: ds,
      });
      setExistingImgs(d.images || []);
      const rawCols = (d.colours || []).map((c) => ({ color_name: c.color_name, color_hex: c.color_hex || '#0F2A47' }));
      setColours(rawCols);
      const vars = (d.variants || []).map((v) => ({
        id: v.id,
        size: String(v.size),
        color: v.color || '',
        color_hex: v.color_hex || '',
        stock: v.stock ?? 0,
        sku: v.sku || '',
        barcode: v.barcode || '',
        selling_price: v.raw_selling_price ?? '',
        is_available: v.is_available !== false,
        size_ind: v.size_ind,
        size_uk: v.size_uk,
        size_us: v.size_us,
        size_eu: v.size_eu,
        size_cm: v.size_cm,
        is_half_size: Boolean(v.is_half_size),
      }));
      if (vars.some((v) => v.is_half_size || /\.5$/.test(v.size))) setShowHalf(true);
      setVariants(vars.length ? vars : ['6', '7', '8', '9', '10', '11'].map((s) => makeVariantRow(s)));
      setShowForm(true);
    } catch {
      toast.error('Failed to load full product details');
    }
  };

  const handleFiles = (e) => {
    const files = Array.from(e.target.files || []);
    setNewFiles((prev) => [...prev, ...files]);
    setPreviews((prev) => [...prev, ...files.map((f) => URL.createObjectURL(f))]);
  };

  const toggleColour = (name, hex) => {
    const exists = colours.some((c) => c.color_name.toLowerCase() === name.toLowerCase());
    if (exists) {
      setColours((prev) => prev.filter((c) => c.color_name.toLowerCase() !== name.toLowerCase()));
      setVariants((prev) => prev.filter((v) => String(v.color || '').toLowerCase() !== name.toLowerCase()));
    } else {
      setColours((prev) => [...prev, { color_name: name, color_hex: hex }]);
      const baseSizes = [...new Set(variants.map((v) => v.size))];
      const useSizes = baseSizes.length ? baseSizes : ['6', '7', '8', '9', '10', '11'];
      setVariants((prev) => {
        if (prev.length > 0 && prev.every((v) => !v.color)) {
          return prev.map((v) => ({ ...v, color: name, color_hex: hex }));
        }
        return [...prev, ...useSizes.map((sz) => makeVariantRow(sz, name, hex, form.gender))];
      });
    }
  };

  const toggleSizeChip = (sz) => {
    const clean = String(sz);
    if (colours.length > 0) {
      const hasAll = colours.every((c) => variants.some((v) => v.color === c.color_name && String(v.size) === clean));
      if (hasAll) {
        setVariants((prev) => prev.filter((v) => String(v.size) !== clean));
      } else {
        setVariants((prev) => {
          const keys = new Set(prev.map((v) => `${v.color}::${v.size}`));
          const add = [];
          colours.forEach((c) => {
            if (!keys.has(`${c.color_name}::${clean}`)) add.push(makeVariantRow(clean, c.color_name, c.color_hex, form.gender));
          });
          return [...prev, ...add].sort((a, b) => a.color.localeCompare(b.color) || Number(a.size) - Number(b.size));
        });
      }
    } else {
      const exists = variants.some((v) => String(v.size) === clean);
      if (exists) setVariants((prev) => prev.filter((v) => String(v.size) !== clean));
      else setVariants((prev) => [...prev, makeVariantRow(clean, '', '', form.gender)].sort((a, b) => Number(a.size) - Number(b.size)));
    }
  };

  const applyRange = (range) => {
    const prevMap = new Map(variants.map((v) => [`${v.color || ''}::${v.size}`, v]));
    if (colours.length > 0) {
      const rows = [];
      colours.forEach((c) => {
        range.forEach((sz) => rows.push(prevMap.get(`${c.color_name}::${sz}`) || makeVariantRow(sz, c.color_name, c.color_hex, form.gender)));
      });
      setVariants(rows);
    } else {
      setVariants(range.map((sz) => prevMap.get(`::${sz}`) || makeVariantRow(sz, '', '', form.gender)));
    }
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    if (!editing && !newFiles.length) return toast.error('Upload at least one shoe image');
    if (!variants.length) return toast.error('Add at least one shoe size');
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('price', form.price);
      if (form.discount_percent !== '') fd.append('discount_percent', form.discount_percent);
      fd.append('gender', form.gender);
      if (form.category_id) fd.append('category_id', form.category_id);
      fd.append('size_system', 'footwear');
      fd.append('product_type', 'footwear');
      fd.append('footwear_size_system', form.footwear_size_system || 'IND');
      if (form.footwear_size_chart_id) fd.append('footwear_size_chart_id', form.footwear_size_chart_id);
      fd.append('fit_type', form.fit_type || 'Regular Fit');
      fd.append('display_sections', JSON.stringify(form.display_sections || []));
      fd.append('specifications', JSON.stringify({
        showcase_theme: form.showcase_theme,
        upper_material: form.upper_material,
        sole_material: form.sole_material,
        closure_type: form.closure_type,
        occasion: form.occasion,
        shoe_width: form.shoe_width,
      }));
      fd.append('colours', JSON.stringify(colours.map((c, idx) => ({ ...c, is_default: idx === 0, sort_order: idx }))));
      fd.append('variants', JSON.stringify(variants.map((v, idx) => ({
        ...v,
        stock: Math.max(0, Number(v.stock || 0)),
        sort_order: idx,
        selling_price: v.selling_price !== '' && v.selling_price !== undefined ? Number(v.selling_price) : undefined,
      }))));
      newFiles.forEach((f) => fd.append('images', f));
      if (editing) {
        fd.append('existing_images', JSON.stringify(existingImgs.map((im, idx) => ({ id: im.id, is_primary: Boolean(im.is_primary), sort_order: idx }))));
      }

      let savedProd;
      if (editing) {
        const res = await api.put(`/products/${editing.id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        savedProd = res.data;
      } else {
        const res = await api.post('/products', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        savedProd = res.data;
      }

      // Sync dedicated dw_footwear_product_details metadata
      if (savedProd?.id) {
        await api.put(`/footwear/products/${savedProd.id}/details`, {
          product_type: 'footwear',
          details: {
            upper_material: form.upper_material,
            sole_material: form.sole_material,
            closure_type: form.closure_type,
            fit_type: form.fit_type,
            occasion: form.occasion,
            shoe_width: form.shoe_width,
            default_size_system: form.footwear_size_system || 'IND',
            size_chart_id: form.footwear_size_chart_id || null,
            supports_half_sizes: variants.some((v) => /\.5$/.test(String(v.size))),
          },
        }).catch(() => {});
      }

      toast.success(editing ? 'Footwear updated live!' : 'New footwear uploaded & published!');
      setShowForm(false);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const toggleFlag = async (p, field) => {
    try {
      await api.put(`/admin/products/${p.id}`, { [field]: !p[field] });
      loadAll();
      toast.success('Updated');
    } catch {
      toast.error('Update failed');
    }
  };

  const deleteProduct = async (p) => {
    if (!confirm(`Delete "${p.title}" permanently?`)) return;
    try {
      await api.delete(`/admin/products/${p.id}`);
      toast.success('Deleted');
      loadAll();
    } catch {
      toast.error('Delete failed');
    }
  };

  const createCategory = async (e) => {
    e.preventDefault();
    if (!newCat.name.trim()) return;
    try {
      await api.post('/footwear/categories', newCat);
      toast.success('Category created');
      setNewCat({ name: '', footwear_group: 'men', gender: 'men', description: '' });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create category');
    }
  };

  const deleteCategory = async (cat) => {
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await api.delete(`/footwear/categories/${cat.id}`);
      toast.success('Category removed');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete category');
    }
  };

  // Protected Admin Gate
  if (!user || !isAdmin) {
    return (
      <div className="studio-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ background: '#fff', border: '1px solid #e5dec9', borderRadius: 18, padding: '40px 32px', maxWidth: 460, textAlign: 'center' }}>
          <ShieldCheck size={42} color="#B89347" style={{ marginBottom: 12 }} />
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Footwear Studio Admin</h1>
          <p style={{ fontSize: 13.5, color: '#4b5563', marginTop: 8, lineHeight: 1.5 }}>
            Sign in with your <strong>DWARKESH CLOTHING &amp; SHOES</strong> admin account to upload, edit, price, configure IND/UK/US/EU size matrices, and manage all footwear live across your Website, Shoes Store &amp; POS.
          </p>
          <button type="button" className="btn-gold" style={{ marginTop: 18, width: '100%' }} onClick={() => setAuthModalOpen(true)}>
            {user ? 'Switch to Admin Account' : 'Sign In as Admin'}
          </button>
        </div>
      </div>
    );
  }

  const filteredProds = products.filter((p) => {
    if (!search.trim()) return true;
    return `${p.title} ${p.product_code || ''} ${p.category_name || ''}`.toLowerCase().includes(search.trim().toLowerCase());
  });

  return (
    <div className="studio-page">
      <div className="studio-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.16em', color: '#8E6E2F', textTransform: 'uppercase' }}>
              {BRAND_NAME} · Connected to Render Backend &amp; Neon DB
            </div>
            <h1 style={{ fontSize: 'clamp(26px, 3.6vw, 38px)', fontWeight: 700, letterSpacing: '-0.02em', marginTop: 4 }}>
              Footwear Studio Admin
            </h1>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className={tab === 'products' ? 'btn-navy' : 'btn-outline'} onClick={() => setTab('products')}>
              Products ({products.length})
            </button>
            <button type="button" className={tab === 'categories' ? 'btn-navy' : 'btn-outline'} onClick={() => setTab('categories')}>
              Categories ({categories.length})
            </button>
            <button type="button" className="btn-outline" onClick={loadAll}><RefreshCw size={14} /></button>
            {tab === 'products' && (
              <button type="button" className="btn-gold" onClick={openCreate}>
                <Plus size={15} /> Upload New Shoe
              </button>
            )}
          </div>
        </div>

        {/* Upload / Edit Modal */}
        {showForm && (
          <div className="overlay-backdrop center" onClick={() => setShowForm(false)}>
            <form
              onSubmit={saveProduct}
              onClick={(e) => e.stopPropagation()}
              className="modal-card"
              style={{ maxWidth: 920 }}
            >
              <div style={{ background: '#0F2A47', color: '#F5F1E8', padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 10, color: '#D4B46A', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase' }}>
                    Syncs Live to Website, Shoes Studio &amp; Desktop POS
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>{editing ? `Edit: ${editing.title}` : 'Upload New Footwear Product'}</div>
                </div>
                <button type="button" onClick={() => setShowForm(false)} style={{ color: '#F5F1E8' }}><X size={18} /></button>
              </div>

              <div style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Core Details */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Product Title *</label>
                    <input className="dwk-input" required placeholder="e.g. Dwarkesh Glide Runner" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Description</label>
                    <textarea className="dwk-input" rows={2} placeholder="Materials, cushioning, occasion & styling notes..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>MRP / Price (₹) *</label>
                    <input className="dwk-input" required type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Discount %</label>
                    <input className="dwk-input" type="number" min="0" max="90" value={form.discount_percent} onChange={(e) => setForm({ ...form, discount_percent: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Gender</label>
                    <select className="dwk-input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                      <option value="men">Men</option>
                      <option value="women">Women</option>
                      <option value="unisex">Unisex</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Footwear Category</label>
                    <select className="dwk-input" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                      <option value="">Select Category...</option>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.footwear_group || c.gender})</option>)}
                    </select>
                  </div>
                </div>

                {/* Stage Showcase Theme Picker */}
                <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5dec9', padding: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Palette size={14} color="#B89347" /> Stage Colourway Theme (Morphs full-screen showcase background!)
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {THEME_KEYS.map((tk) => {
                      const t = THEMES[tk];
                      const on = form.showcase_theme === tk;
                      return (
                        <button
                          key={tk}
                          type="button"
                          onClick={() => setForm({ ...form, showcase_theme: tk })}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 10px', borderRadius: 99, fontSize: 11.5, fontWeight: 700,
                            border: on ? '2px solid #0F2A47' : '1px solid #d7ceb9', background: on ? '#0F2A47' : '#FAF7F0', color: on ? '#F5F1E8' : '#0F2A47',
                          }}
                        >
                          <span style={{ width: 12, height: 12, borderRadius: '50%', background: t.bgA, border: '1px solid rgba(0,0,0,0.2)' }} />
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Images Upload */}
                <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5dec9', padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <strong style={{ fontSize: 12.5 }}>Product Photos ({existingImgs.length + newFiles.length})</strong>
                    <label className="btn-outline" style={{ padding: '5px 12px', fontSize: 12, cursor: 'pointer' }}>
                      <Upload size={13} /> Upload Images
                      <input type="file" multiple accept="image/*" style={{ display: 'none' }} onChange={handleFiles} />
                    </label>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {existingImgs.map((im) => (
                      <div key={im.id} style={{ position: 'relative', width: 72, height: 72, borderRadius: 8, border: '1px solid #d7ceb9', overflow: 'hidden', background: '#FAF7F0' }}>
                        <img src={resolveImageUrl(im.image_url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        <button type="button" onClick={() => setExistingImgs((prev) => prev.filter((x) => x.id !== im.id))} style={{ position: 'absolute', top: 2, right: 2, background: '#dc2626', color: '#fff', borderRadius: '50%', width: 18, height: 18, display: 'grid', placeItems: 'center' }}><X size={10} /></button>
                      </div>
                    ))}
                    {previews.map((src, i) => (
                      <div key={src} style={{ position: 'relative', width: 72, height: 72, borderRadius: 8, border: '1.5px solid #B89347', overflow: 'hidden', background: '#FAF7F0' }}>
                        <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        <button type="button" onClick={() => { setNewFiles((p) => p.filter((_, idx) => idx !== i)); setPreviews((p) => p.filter((_, idx) => idx !== i)); }} style={{ position: 'absolute', top: 2, right: 2, background: '#dc2626', color: '#fff', borderRadius: '50%', width: 18, height: 18, display: 'grid', placeItems: 'center' }}><X size={10} /></button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footwear Specs */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8 }}>
                  <div><label style={{ fontSize: 11, fontWeight: 700 }}>Upper Material</label><input className="dwk-input" value={form.upper_material} onChange={(e) => setForm({ ...form, upper_material: e.target.value })} /></div>
                  <div><label style={{ fontSize: 11, fontWeight: 700 }}>Sole Material</label><input className="dwk-input" value={form.sole_material} onChange={(e) => setForm({ ...form, sole_material: e.target.value })} /></div>
                  <div><label style={{ fontSize: 11, fontWeight: 700 }}>Closure Type</label><input className="dwk-input" value={form.closure_type} onChange={(e) => setForm({ ...form, closure_type: e.target.value })} /></div>
                  <div><label style={{ fontSize: 11, fontWeight: 700 }}>Occasion</label><input className="dwk-input" value={form.occasion} onChange={(e) => setForm({ ...form, occasion: e.target.value })} /></div>
                  <div><label style={{ fontSize: 11, fontWeight: 700 }}>Fit Type</label><input className="dwk-input" value={form.fit_type} onChange={(e) => setForm({ ...form, fit_type: e.target.value })} /></div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Size Chart</label>
                    <select className="dwk-input" value={form.footwear_size_chart_id} onChange={(e) => setForm({ ...form, footwear_size_chart_id: e.target.value })}>
                      <option value="">Auto-match</option>
                      {charts.map((ch) => <option key={ch.id} value={ch.id}>{ch.name}</option>)}
                    </select>
                  </div>
                </div>

                {/* Colour Variants */}
                <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5dec9', padding: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Colours ({colours.length})</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                    {COLOUR_SWATCHES.map((sw) => {
                      const on = colours.some((c) => c.color_name.toLowerCase() === sw.name.toLowerCase());
                      return (
                        <button
                          key={sw.name}
                          type="button"
                          onClick={() => toggleColour(sw.name, sw.hex)}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 99, fontSize: 11.5, fontWeight: 600,
                            border: on ? '1.5px solid #0F2A47' : '1px solid #d7ceb9', background: on ? '#0F2A47' : '#FAF7F0', color: on ? '#fff' : '#0F2A47',
                          }}
                        >
                          <span style={{ width: 10, height: 10, borderRadius: '50%', background: sw.hex, border: '1px solid rgba(0,0,0,0.2)' }} />
                          {sw.name}
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <input type="color" value={customColourHex} onChange={(e) => setCustomColourHex(e.target.value)} style={{ width: 36, height: 34, borderRadius: 6, border: '1px solid #d7ceb9' }} />
                    <input className="dwk-input" style={{ width: 190 }} placeholder="Custom colour name" value={customColourName} onChange={(e) => setCustomColourName(e.target.value)} />
                    <button type="button" className="btn-outline" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => { if (customColourName.trim()) { toggleColour(customColourName.trim(), customColourHex); setCustomColourName(''); } }}>
                      + Add Colour
                    </button>
                  </div>
                </div>

                {/* Footwear Size Matrix */}
                <div style={{ background: '#fff', borderRadius: 12, border: '1.5px solid #B89347', padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                    <strong style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Ruler size={14} color="#B89347" /> Footwear Size Matrix (IND / UK / US / EU)
                    </strong>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button type="button" className="btn-outline" style={{ padding: '4px 9px', fontSize: 11 }} onClick={() => applyRange(['6', '7', '8', '9', '10', '11'])}>Men (6–11)</button>
                      <button type="button" className="btn-outline" style={{ padding: '4px 9px', fontSize: 11 }} onClick={() => applyRange(['3', '4', '5', '6', '7', '8'])}>Women (3–8)</button>
                      <button type="button" className="btn-outline" style={{ padding: '4px 9px', fontSize: 11 }} onClick={() => applyRange(FOOTWEAR_WHOLE_SIZES)}>Full (3–12)</button>
                      <button type="button" className={showHalf ? 'btn-gold' : 'btn-outline'} style={{ padding: '4px 9px', fontSize: 11 }} onClick={() => setShowHalf((v) => !v)}>
                        {showHalf ? 'Hide Half Sizes' : '+ Half Sizes'}
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(76px, 1fr))', gap: 6, marginBottom: 12 }}>
                    {(showHalf ? FOOTWEAR_ALL_SIZES : FOOTWEAR_WHOLE_SIZES).map((sz) => {
                      const on = variants.some((v) => String(v.size) === sz);
                      const ref = FOOTWEAR_INTL_MAP[sz];
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => toggleSizeChip(sz)}
                          style={{
                            padding: '6px 4px', borderRadius: 8, textAlign: 'center',
                            border: on ? '1.5px solid #0F2A47' : '1px solid #d7ceb9',
                            background: on ? '#0F2A47' : '#FAF7F0', color: on ? '#F5F1E8' : '#0F2A47',
                          }}
                        >
                          <div style={{ fontSize: 12, fontWeight: 700 }}>UK {sz}</div>
                          {ref && <div style={{ fontSize: 9, color: on ? '#D4B46A' : '#6b7280' }}>EU {ref.eu}</div>}
                        </button>
                      );
                    })}
                  </div>

                  {/* Variant Stock & SKU Table */}
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                      <thead>
                        <tr style={{ background: '#FAF7F0', borderBottom: '1px solid #e5dec9', textAlign: 'left' }}>
                          <th style={{ padding: 6 }}>Colour</th>
                          <th style={{ padding: 6 }}>Size (UK / EU)</th>
                          <th style={{ padding: 6, width: 78 }}>Stock</th>
                          <th style={{ padding: 6 }}>SKU (auto)</th>
                          <th style={{ padding: 6 }}>Barcode</th>
                          <th style={{ padding: 6, width: 90 }}>Price ₹</th>
                        </tr>
                      </thead>
                      <tbody>
                        {variants.map((v, i) => (
                          <tr key={`${v.color}-${v.size}-${i}`} style={{ borderBottom: '1px solid #f0eadc' }}>
                            <td style={{ padding: 5, fontWeight: 600 }}>{v.color || 'Default'}</td>
                            <td style={{ padding: 5, fontWeight: 700 }}>UK {v.size}{v.size_eu ? ` / EU ${v.size_eu}` : ''}</td>
                            <td style={{ padding: 5 }}><input className="dwk-input" type="number" min="0" style={{ padding: '4px 6px', fontSize: 12 }} value={v.stock} onChange={(e) => setVariants((prev) => prev.map((x, idx) => idx === i ? { ...x, stock: e.target.value } : x))} /></td>
                            <td style={{ padding: 5 }}><input className="dwk-input" style={{ padding: '4px 6px', fontSize: 11, fontFamily: 'monospace' }} placeholder="Auto" value={v.sku || ''} onChange={(e) => setVariants((prev) => prev.map((x, idx) => idx === i ? { ...x, sku: e.target.value } : x))} /></td>
                            <td style={{ padding: 5 }}><input className="dwk-input" style={{ padding: '4px 6px', fontSize: 11, fontFamily: 'monospace' }} placeholder="Auto EAN-13" value={v.barcode || ''} onChange={(e) => setVariants((prev) => prev.map((x, idx) => idx === i ? { ...x, barcode: e.target.value } : x))} /></td>
                            <td style={{ padding: 5 }}><input className="dwk-input" type="number" style={{ padding: '4px 6px', fontSize: 12 }} placeholder="Base" value={v.selling_price ?? ''} onChange={(e) => setVariants((prev) => prev.map((x, idx) => idx === i ? { ...x, selling_price: e.target.value } : x))} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Display Sections */}
                <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5dec9', padding: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Layers size={14} color="#B89347" /> Display Sections (Website Homepage &amp; Footwear Studio)
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {DISPLAY_SECTIONS.map((sec) => {
                      const on = (form.display_sections || []).includes(sec.key);
                      return (
                        <button
                          key={sec.key}
                          type="button"
                          onClick={() => {
                            setForm((prev) => {
                              const set = new Set(prev.display_sections || []);
                              if (set.has(sec.key)) set.delete(sec.key);
                              else set.add(sec.key);
                              return { ...prev, display_sections: [...set] };
                            });
                          }}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 99, fontSize: 11.5, fontWeight: 600,
                            border: on ? '1.5px solid #0F2A47' : '1px solid #d7ceb9', background: on ? '#0F2A47' : '#FAF7F0', color: on ? '#D4B46A' : '#0F2A47',
                          }}
                        >
                          {on && <Check size={11} />} {sec.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div style={{ padding: '14px 20px', borderTop: '1px solid #e5dec9', background: '#fff', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" disabled={saving} className="btn-gold">
                  {saving ? 'Saving...' : editing ? 'Save Changes Live' : 'Upload & Publish Shoe'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 1: PRODUCTS TABLE */}
        {tab === 'products' && (
          <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e5dec9', overflow: 'hidden' }}>
            <div style={{ padding: 14, borderBottom: '1px solid #e5dec9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                <input className="dwk-input" style={{ paddingLeft: 32, width: 260 }} placeholder="Search footwear, code, category..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <span style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 600 }}>{filteredProds.length} live footwear products</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#FAF7F0', textAlign: 'left', color: '#4b5563', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    <th style={{ padding: '10px 14px' }}>Shoe</th>
                    <th style={{ padding: '10px 14px' }}>Category</th>
                    <th style={{ padding: '10px 14px' }}>Price</th>
                    <th style={{ padding: '10px 14px' }}>Stock</th>
                    <th style={{ padding: '10px 14px' }}>Flags</th>
                    <th style={{ padding: '10px 14px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} style={{ padding: 36, textAlign: 'center', color: '#6b7280' }}>Loading footwear...</td></tr>
                  ) : filteredProds.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: 48, textAlign: 'center', color: '#6b7280' }}>No footwear uploaded yet. Click <strong>Upload New Shoe</strong> to publish your first pair.</td></tr>
                  ) : filteredProds.map((p) => (
                    <tr key={p.id} style={{ borderTop: '1px solid #f0eadc' }}>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img src={resolveImageUrl(p.primary_image) || 'https://placehold.co/48x48/FAF7F0/0F2A47?text=IMG'} alt="" style={{ width: 46, height: 46, objectFit: 'contain', borderRadius: 8, background: '#FAF7F0', border: '1px solid #e5dec9' }} />
                          <div>
                            <div style={{ fontWeight: 700 }}>{p.title}</div>
                            <div style={{ fontSize: 11, color: '#6b7280' }}>{p.product_code || `#${p.id}`} · {p.gender}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '10px 14px', fontSize: 12.5 }}>{p.category_name || '—'}</td>
                      <td style={{ padding: '10px 14px', fontWeight: 700 }}>{formatINR(effectivePriceOf(p))}</td>
                      <td style={{ padding: '10px 14px' }}>{p.total_stock ?? (p.variants || []).reduce((s, v) => s + Number(v.stock || 0), 0)}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" onClick={() => toggleFlag(p, 'is_featured')} style={{ padding: '4px 8px', borderRadius: 7, fontSize: 11, fontWeight: 700, background: p.is_featured ? '#fef3c7' : '#f3f4f6', color: p.is_featured ? '#92400e' : '#6b7280', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Star size={11} /> {p.is_featured ? 'Featured' : 'Feature'}
                          </button>
                          <button type="button" onClick={() => toggleFlag(p, 'is_trending')} style={{ padding: '4px 8px', borderRadius: 7, fontSize: 11, fontWeight: 700, background: p.is_trending ? '#fee2e2' : '#f3f4f6', color: p.is_trending ? '#991b1b' : '#6b7280', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Flame size={11} /> {p.is_trending ? 'Trending' : 'Trend'}
                          </button>
                        </div>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" className="btn-outline" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => openEdit(p)}>
                            <Pencil size={12} /> Edit
                          </button>
                          <button type="button" style={{ padding: '6px 9px', borderRadius: 8, background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }} onClick={() => deleteProduct(p)}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: CATEGORIES */}
        {tab === 'categories' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <form onSubmit={createCategory} style={{ background: '#fff', borderRadius: 16, border: '1px solid #e5dec9', padding: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, alignItems: 'end' }}>
              <div><label style={{ fontSize: 11, fontWeight: 700 }}>Category Name *</label><input className="dwk-input" required placeholder="e.g. Trail Sneakers" value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} /></div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700 }}>Group</label>
                <select className="dwk-input" value={newCat.footwear_group} onChange={(e) => setNewCat({ ...newCat, footwear_group: e.target.value, gender: e.target.value === 'specialized' ? 'unisex' : e.target.value })}>
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                  <option value="unisex">Unisex</option>
                  <option value="specialized">Specialized / Sports</option>
                </select>
              </div>
              <div><label style={{ fontSize: 11, fontWeight: 700 }}>Description</label><input className="dwk-input" placeholder="Optional SEO note" value={newCat.description} onChange={(e) => setNewCat({ ...newCat, description: e.target.value })} /></div>
              <button type="submit" className="btn-gold"><Plus size={14} /> Add Category</button>
            </form>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
              {categories.map((c) => (
                <div key={c.id} style={{ background: '#fff', border: '1px solid #e5dec9', borderRadius: 12, padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{c.name}</div>
                    <div style={{ fontSize: 11, color: '#6b7280', textTransform: 'capitalize' }}>{c.footwear_group || c.gender} · {c.product_count ?? 0} shoes</div>
                  </div>
                  <button type="button" onClick={() => deleteCategory(c)} style={{ color: '#dc2626', padding: 4 }}><Trash2 size={13} /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        <footer style={{ marginTop: 40, textAlign: 'center', fontSize: 11.5, color: '#6b7280' }}>
          <strong style={{ color: '#0F2A47' }}>{BRAND_NAME}</strong> · Operation Partner: {OPERATION_PARTNER}
        </footer>
      </div>
    </div>
  );
}
