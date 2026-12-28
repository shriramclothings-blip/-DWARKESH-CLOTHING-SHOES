import { useEffect, useState, useCallback } from 'react';
import { Layers, Ruler, Package, Plus, Trash2, Save, RefreshCw, CheckCircle2 } from 'lucide-react';
import api from '../../../utils/api';
import toast from 'react-hot-toast';

const DEFAULT_MATRIX = [
  { size_ind: '6', size_uk: '6', size_us: '7', size_eu: '39', size_cm: '24.5', is_half_size: false },
  { size_ind: '7', size_uk: '7', size_us: '8', size_eu: '40', size_cm: '25.0', is_half_size: false },
  { size_ind: '8', size_uk: '8', size_us: '9', size_eu: '41-42', size_cm: '26.0', is_half_size: false },
  { size_ind: '9', size_uk: '9', size_us: '10', size_eu: '42-43', size_cm: '27.0', is_half_size: false },
  { size_ind: '10', size_uk: '10', size_us: '11', size_eu: '44', size_cm: '28.0', is_half_size: false },
];

export default function AdminFootwearStudio() {
  const [tab, setTab] = useState('categories');
  const [categories, setCategories] = useState([]);
  const [charts, setCharts] = useState([]);
  const [attrs, setAttrs] = useState([]);
  const [products, setProducts] = useState([]);
  const [groupFilter, setGroupFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [newCat, setNewCat] = useState({ name: '', gender: 'men', footwear_group: 'men', sort_order: 500 });
  const [selectedProdId, setSelectedProdId] = useState('');
  const [fwForm, setFwForm] = useState({
    product_type: 'footwear',
    brand_name: '',
    manufacturer_name: '',
    footwear_group: 'men',
    upper_material: 'genuine-leather',
    sole_material: 'rubber',
    closure_type: 'lace-up',
    toe_shape: 'round',
    heel_type: 'flat',
    heel_height_cm: '',
    shoe_width: 'regular',
    fit_type: 'true-to-size',
    sport_category: '',
    occasion: 'casual',
    season: 'All Season',
    country_of_origin: 'India',
    care_instructions: 'Wipe gently with a clean dry cloth. Store in a breathable dust bag.',
    size_chart_id: '',
    default_size_system: 'IND',
    supports_half_sizes: false,
  });
  const [coloursInput, setColoursInput] = useState('Black, White');
  const [matrixRows, setMatrixRows] = useState(
    DEFAULT_MATRIX.map((r) => ({ ...r, color: 'Black', stock: 10, selling_price: '', mrp: '', sku: '' }))
  );
  const [savingMatrix, setSavingMatrix] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, chRes, aRes, pRes] = await Promise.allSettled([
        api.get('/footwear/categories?include_inactive=1'),
        api.get('/footwear/size-charts'),
        api.get('/footwear/attributes'),
        api.get('/products?limit=100'),
      ]);
      if (cRes.status === 'fulfilled') setCategories(cRes.value.data?.categories || []);
      if (chRes.status === 'fulfilled') setCharts(chRes.value.data?.size_charts || []);
      if (aRes.status === 'fulfilled') setAttrs(aRes.value.data?.attributes || []);
      if (pRes.status === 'fulfilled') {
        const list = pRes.value.data?.products || pRes.value.data || [];
        setProducts(Array.isArray(list) ? list : []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const attrOpts = (key) => attrs.find((a) => a.attr_key === key)?.values || [];

  const createCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/footwear/categories', newCat);
      toast.success('Footwear category created!');
      setNewCat({ name: '', gender: 'men', footwear_group: 'men', sort_order: 500 });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create category');
    }
  };

  const toggleCategory = async (c) => {
    try {
      await api.put(`/footwear/categories/${c.id}`, { is_active: !c.is_active });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Update failed');
    }
  };

  const deleteCategory = async (c) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    try {
      await api.delete(`/footwear/categories/${c.id}`);
      toast.success('Category deleted');
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Cannot delete category');
    }
  };

  const generateMatrixFromChart = (includeHalf = fwForm.supports_half_sizes) => {
    const ch = charts.find((c) => String(c.id) === String(fwForm.size_chart_id)) || charts[0];
    const entries = (ch?.entries || DEFAULT_MATRIX).filter((e) => includeHalf || !e.is_half_size);
    const colours = coloursInput.split(',').map((s) => s.trim()).filter(Boolean);
    const colList = colours.length ? colours : ['Standard'];
    const built = [];
    for (const col of colList) {
      for (const e of entries) {
        built.push({
          color: col,
          size_ind: e.size_ind,
          size_uk: e.size_uk || e.size_ind,
          size_us: fwForm.footwear_group === 'women' ? (e.size_us_women || e.size_us_men || '') : (e.size_us_men || e.size_us || ''),
          size_eu: e.size_eu || '',
          size_cm: e.foot_length_cm || e.size_cm || '',
          is_half_size: Boolean(e.is_half_size || String(e.size_ind).includes('.')),
          stock: 10,
          selling_price: '',
          mrp: '',
          sku: '',
        });
      }
    }
    setMatrixRows(built);
    toast.success(`Generated ${built.length} colour × size variant rows`);
  };

  const saveProductMatrix = async () => {
    if (!selectedProdId) return toast.error('Select a product first');
    setSavingMatrix(true);
    try {
      await api.put(`/footwear/products/${selectedProdId}/details`, {
        product_type: fwForm.product_type,
        details: fwForm,
        variants: matrixRows,
      });
      toast.success('Footwear details & international size matrix saved!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save footwear matrix');
    } finally {
      setSavingMatrix(false);
    }
  };

  const filteredCats = groupFilter === 'all' ? categories : categories.filter((c) => c.footwear_group === groupFilter);

  const card = { background: '#FFFFFF', border: '1px solid #DDD4C2', borderRadius: 12, padding: 18 };
  const btn = (bg = '#0F2A47', color = '#F5F1E8') => ({
    display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px',
    borderRadius: 8, background: bg, color, border: '1px solid rgba(15,42,71,0.12)',
    fontSize: 12.5, fontWeight: 700, cursor: 'pointer',
  });
  const inp = { width: '100%', padding: '8px 10px', borderRadius: 7, border: '1px solid #CBD5E1', fontSize: 12.5, boxSizing: 'border-box' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div style={{ background: '#0F2A47', borderRadius: 14, padding: '18px 22px', borderBottom: '3px solid #B89347', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <div style={{ fontSize: 10, letterSpacing: '0.2em', color: '#D4B46A', fontWeight: 700, textTransform: 'uppercase' }}>
            DWARKESH CLOTHING &amp; SHOES · FOOTWEAR STUDIO
          </div>
          <h2 style={{ margin: '4px 0 2px', color: '#F5F1E8', fontSize: 21, fontWeight: 700 }}>
            Footwear Categories, Size Matrix &amp; International Sizing
          </h2>
          <p style={{ margin: 0, color: '#C2CCD8', fontSize: 12.5 }}>
            Manage {categories.length} footwear categories, {charts.length} size charts (IND / UK / US / EU / CM / Mondopoint), half sizes, SKUs &amp; barcodes.
          </p>
        </div>
        <button onClick={loadAll} style={btn('#B89347', '#0A1D33')}><RefreshCw size={14} /> Refresh</button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[
          { k: 'categories', label: `Categories (${categories.length})`, icon: Layers },
          { k: 'charts', label: `Size Charts (${charts.length})`, icon: Ruler },
          { k: 'matrix', label: 'Product Type & Size Matrix', icon: Package },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.k;
          return (
            <button key={t.k} onClick={() => setTab(t.k)} style={btn(active ? '#0F2A47' : '#FAF8F3', active ? '#F5F1E8' : '#0F2A47')}>
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CATEGORIES */}
      {tab === 'categories' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <form onSubmit={createCategory} style={{ ...card, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, alignItems: 'end' }}>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 4 }}>New Footwear Category</label>
              <input required placeholder="e.g. Men's Leather Mules" value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} style={inp} />
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 4 }}>Group</label>
              <select value={newCat.footwear_group} onChange={(e) => setNewCat({ ...newCat, footwear_group: e.target.value, gender: e.target.value === 'specialized' ? 'unisex' : e.target.value })} style={inp}>
                <option value="men">Men&apos;s</option>
                <option value="women">Women&apos;s</option>
                <option value="unisex">Unisex</option>
                <option value="specialized">Specialized</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 4 }}>Sort Order</label>
              <input type="number" value={newCat.sort_order} onChange={(e) => setNewCat({ ...newCat, sort_order: Number(e.target.value) })} style={inp} />
            </div>
            <button type="submit" style={btn('#0F2A47', '#F5F1E8')}><Plus size={14} /> Add Category</button>
          </form>

          <div style={card}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {['all', 'men', 'women', 'unisex', 'specialized'].map((g) => (
                <button key={g} onClick={() => setGroupFilter(g)} style={{ padding: '5px 12px', borderRadius: 99, fontSize: 11.5, fontWeight: 700, border: '1px solid #DDD4C2', background: groupFilter === g ? '#B89347' : '#FAF8F3', color: '#0F2A47', cursor: 'pointer', textTransform: 'capitalize' }}>
                  {g}
                </button>
              ))}
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: '#F5F1E8', textAlign: 'left', borderBottom: '1px solid #DDD4C2' }}>
                    <th style={{ padding: 8 }}>Name</th>
                    <th style={{ padding: 8 }}>Slug</th>
                    <th style={{ padding: 8 }}>Group</th>
                    <th style={{ padding: 8 }}>Products</th>
                    <th style={{ padding: 8 }}>Status</th>
                    <th style={{ padding: 8, textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCats.map((c) => (
                    <tr key={c.id} style={{ borderBottom: '1px solid #ECE6D9' }}>
                      <td style={{ padding: 8, fontWeight: 700, color: '#0F2A47' }}>{c.name}</td>
                      <td style={{ padding: 8, fontFamily: 'monospace', fontSize: 11.5, color: '#5A6472' }}>{c.slug}</td>
                      <td style={{ padding: 8, textTransform: 'capitalize' }}>{c.footwear_group}</td>
                      <td style={{ padding: 8 }}>{c.product_count ?? 0}</td>
                      <td style={{ padding: 8 }}>
                        <button onClick={() => toggleCategory(c)} style={{ padding: '3px 10px', borderRadius: 99, border: 'none', fontSize: 11, fontWeight: 700, cursor: 'pointer', background: c.is_active ? '#DCFCE7' : '#FEE2E2', color: c.is_active ? '#166534' : '#991B1B' }}>
                          {c.is_active ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td style={{ padding: 8, textAlign: 'right' }}>
                        <button onClick={() => deleteCategory(c)} style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer' }} title="Delete">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!loading && !filteredCats.length && <tr><td colSpan={6} style={{ padding: 16, textAlign: 'center', color: '#6B7280' }}>No categories in this group.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SIZE CHARTS */}
      {tab === 'charts' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {charts.map((ch) => (
            <div key={ch.id} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0F2A47' }}>{ch.name}</h3>
                  <div style={{ fontSize: 11.5, color: '#5A6472' }}>
                    Gender: <strong style={{ textTransform: 'capitalize' }}>{ch.gender}</strong> · Default System: <strong>{ch.default_system}</strong> · Half Sizes: <strong>{ch.supports_half_sizes ? 'Yes' : 'No'}</strong>
                  </div>
                </div>
                {ch.is_default && <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: '#F6EFE0', color: '#8E6E2F', height: 'fit-content' }}>Default Chart</span>}
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: '#0F2A47', color: '#F5F1E8', textAlign: 'center' }}>
                      <th style={{ padding: 6 }}>IND</th><th style={{ padding: 6 }}>UK</th><th style={{ padding: 6 }}>US M</th><th style={{ padding: 6 }}>US W</th><th style={{ padding: 6 }}>EU</th><th style={{ padding: 6 }}>Foot (cm)</th><th style={{ padding: 6 }}>Mondopoint</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(ch.entries || []).map((e) => (
                      <tr key={e.id || e.size_ind} style={{ borderBottom: '1px solid #ECE6D9', textAlign: 'center', background: e.is_half_size ? '#FAF8F3' : '#FFFFFF' }}>
                        <td style={{ padding: 6, fontWeight: 700 }}>{e.size_ind}</td>
                        <td style={{ padding: 6 }}>{e.size_uk}</td>
                        <td style={{ padding: 6 }}>{e.size_us_men || '—'}</td>
                        <td style={{ padding: 6 }}>{e.size_us_women || '—'}</td>
                        <td style={{ padding: 6 }}>{e.size_eu || '—'}</td>
                        <td style={{ padding: 6 }}>{e.foot_length_cm ? `${Number(e.foot_length_cm)} cm` : '—'}</td>
                        <td style={{ padding: 6 }}>{e.mondopoint_mm || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: PRODUCT TYPE & SIZE MATRIX */}
      {tab === 'matrix' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ ...card, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 4 }}>Select Product</label>
              <select value={selectedProdId} onChange={(e) => setSelectedProdId(e.target.value)} style={inp}>
                <option value="">-- Choose product --</option>
                {products.map((p) => <option key={p.id} value={p.id}>#{p.id} — {p.title}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 4 }}>Product Type</label>
              <select value={fwForm.product_type} onChange={(e) => setFwForm({ ...fwForm, product_type: e.target.value })} style={inp}>
                <option value="clothing">Clothing</option>
                <option value="footwear">Footwear</option>
                <option value="accessories">Accessories</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 4 }}>Size Chart</label>
              <select value={fwForm.size_chart_id} onChange={(e) => setFwForm({ ...fwForm, size_chart_id: e.target.value })} style={inp}>
                <option value="">Auto (Default by Gender)</option>
                {charts.map((ch) => <option key={ch.id} value={ch.id}>{ch.name}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 4 }}>Brand / Manufacturer</label>
              <input placeholder="e.g. Dwarkesh Signature" value={fwForm.brand_name} onChange={(e) => setFwForm({ ...fwForm, brand_name: e.target.value })} style={inp} />
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 4 }}>Upper Material</label>
              <select value={fwForm.upper_material} onChange={(e) => setFwForm({ ...fwForm, upper_material: e.target.value })} style={inp}>
                {attrOpts('upper_material').map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 4 }}>Sole Material</label>
              <select value={fwForm.sole_material} onChange={(e) => setFwForm({ ...fwForm, sole_material: e.target.value })} style={inp}>
                {attrOpts('sole_material').map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 4 }}>Closure Type</label>
              <select value={fwForm.closure_type} onChange={(e) => setFwForm({ ...fwForm, closure_type: e.target.value })} style={inp}>
                {attrOpts('closure_type').map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 4 }}>Occasion</label>
              <select value={fwForm.occasion} onChange={(e) => setFwForm({ ...fwForm, occasion: e.target.value })} style={inp}>
                {attrOpts('occasion').map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
              </select>
            </div>
          </div>

          <div style={card}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 12 }}>
              <input value={coloursInput} onChange={(e) => setColoursInput(e.target.value)} placeholder="Colours (comma separated)" style={{ ...inp, maxWidth: 260 }} />
              <label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <input type="checkbox" checked={fwForm.supports_half_sizes} onChange={(e) => setFwForm({ ...fwForm, supports_half_sizes: e.target.checked })} />
                Include Half Sizes
              </label>
              <button type="button" onClick={() => generateMatrixFromChart(fwForm.supports_half_sizes)} style={btn('#F5F1E8', '#0F2A47')}>
                <Layers size={14} /> Generate Matrix
              </button>
              <button type="button" onClick={saveProductMatrix} disabled={savingMatrix} style={{ ...btn('#0F2A47', '#F5F1E8'), marginLeft: 'auto' }}>
                <Save size={14} /> {savingMatrix ? 'Saving...' : 'Save Footwear Matrix'}
              </button>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ background: '#0F2A47', color: '#F5F1E8' }}>
                    <th style={{ padding: 6 }}>Colour</th><th style={{ padding: 6 }}>IND</th><th style={{ padding: 6 }}>UK</th><th style={{ padding: 6 }}>US</th><th style={{ padding: 6 }}>EU</th><th style={{ padding: 6 }}>CM</th><th style={{ padding: 6 }}>Stock</th><th style={{ padding: 6 }}>SKU (auto if blank)</th>
                  </tr>
                </thead>
                <tbody>
                  {matrixRows.map((row, idx) => (
                    <tr key={`${row.color}-${row.size_ind}-${idx}`} style={{ borderBottom: '1px solid #ECE6D9' }}>
                      <td style={{ padding: 4 }}><input value={row.color} onChange={(e) => setMatrixRows(p => p.map((x, i) => i === idx ? { ...x, color: e.target.value } : x))} style={{ ...inp, padding: 5 }} /></td>
                      <td style={{ padding: 4 }}><input value={row.size_ind} onChange={(e) => setMatrixRows(p => p.map((x, i) => i === idx ? { ...x, size_ind: e.target.value } : x))} style={{ ...inp, padding: 5, width: 52 }} /></td>
                      <td style={{ padding: 4 }}><input value={row.size_uk} onChange={(e) => setMatrixRows(p => p.map((x, i) => i === idx ? { ...x, size_uk: e.target.value } : x))} style={{ ...inp, padding: 5, width: 52 }} /></td>
                      <td style={{ padding: 4 }}><input value={row.size_us} onChange={(e) => setMatrixRows(p => p.map((x, i) => i === idx ? { ...x, size_us: e.target.value } : x))} style={{ ...inp, padding: 5, width: 52 }} /></td>
                      <td style={{ padding: 4 }}><input value={row.size_eu} onChange={(e) => setMatrixRows(p => p.map((x, i) => i === idx ? { ...x, size_eu: e.target.value } : x))} style={{ ...inp, padding: 5, width: 64 }} /></td>
                      <td style={{ padding: 4 }}><input value={row.size_cm} onChange={(e) => setMatrixRows(p => p.map((x, i) => i === idx ? { ...x, size_cm: e.target.value } : x))} style={{ ...inp, padding: 5, width: 56 }} /></td>
                      <td style={{ padding: 4 }}><input type="number" min={0} value={row.stock} onChange={(e) => setMatrixRows(p => p.map((x, i) => i === idx ? { ...x, stock: Number(e.target.value) } : x))} style={{ ...inp, padding: 5, width: 64 }} /></td>
                      <td style={{ padding: 4 }}><input value={row.sku} placeholder="Auto-generated" onChange={(e) => setMatrixRows(p => p.map((x, i) => i === idx ? { ...x, sku: e.target.value } : x))} style={{ ...inp, padding: 5 }} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: 10, fontSize: 11.5, color: '#5A6472', display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={14} color="#16A34A" /> Unique SKUs &amp; EAN-13 barcodes are validated and auto-generated server-side to prevent duplicates across POS &amp; website.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
