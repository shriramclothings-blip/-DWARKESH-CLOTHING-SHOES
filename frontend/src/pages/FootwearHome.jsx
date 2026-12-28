import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Ruler, ArrowRight, SlidersHorizontal, ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import api from '../utils/api';
import FootwearSizeGuideModal from '../components/FootwearSizeGuideModal';
import { useAuth } from '../context/AuthContext';

const GROUPS = [
  { key: 'all', label: 'All Footwear' },
  { key: 'men', label: "Men's" },
  { key: 'women', label: "Women's" },
  { key: 'unisex', label: 'Unisex' },
  { key: 'specialized', label: 'Specialized' },
];

const QUICK_SIZES = ['3', '4', '5', '6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10', '11', '12'];

export default function FootwearHome() {
  const { user } = useAuth();
  const [homeData, setHomeData] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [guideOpen, setGuideOpen] = useState(false);

  const [group, setGroup] = useState('all');
  const [category, setCategory] = useState('all');
  const [size, setSize] = useState('');
  const [occasion, setOccasion] = useState('');
  const [material, setMaterial] = useState('');
  const [sort, setSort] = useState('recommended');
  const [inStock, setInStock] = useState(false);

  useEffect(() => {
    document.title = 'Footwear Department | Men, Women, Sports & Ethnic | DWARKESH CLOTHING & SHOES';
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'description'; document.head.appendChild(meta); }
    meta.content = 'Explore Dwarkesh Clothing & Shoes Footwear — Men\'s, Women\'s, Unisex & Specialized shoes with IND, UK, US & EU international sizing, half sizes, and full outfit pairing.';
    api.get('/footwear/home').then((r) => setHomeData(r.data)).catch(() => {});
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get('/footwear/products', {
        params: {
          group: group !== 'all' ? group : undefined,
          category: category !== 'all' ? category : undefined,
          size: size || undefined,
          occasion: occasion || undefined,
          material: material || undefined,
          sort,
          in_stock: inStock ? '1' : undefined,
          limit: 24,
        },
      });
      setProducts(r.data?.products || []);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [group, category, size, occasion, material, sort, inStock]);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  const byGroup = homeData?.categories_by_group || { men: [], women: [], unisex: [], specialized: [] };
  const visibleCats = group === 'all' ? (homeData?.all_categories || []) : (byGroup[group] || []);

  const attrValues = (key) => (homeData?.filters_meta || []).find((a) => a.attr_key === key)?.values || [];

  return (
    <div style={{ background: '#FAF8F3', minHeight: '100vh' }}>
      {/* Hero Banner */}
      <section style={{ background: 'linear-gradient(125deg, #0F2A47 0%, #0A1D33 100%)', color: '#F5F1E8', padding: '56px 24px 48px', borderBottom: '3px solid #B89347' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 28, alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#D4B46A', textTransform: 'uppercase', marginBottom: 10 }}>
              DWARKESH CLOTHING &amp; SHOES · DEDICATED FOOTWEAR
            </div>
            <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(30px, 4.5vw, 48px)', lineHeight: 1.12, margin: '0 0 14px', fontWeight: 700 }}>
              Step Into Precision Craft &amp; Fit
            </h1>
            <p style={{ color: '#C2CCD8', fontSize: 15, lineHeight: 1.65, maxWidth: 540, margin: '0 0 22px' }}>
              Formal Oxfords, everyday sneakers, performance running shoes, heels &amp; handcrafted ethnic juttis — engineered with IND, UK, US &amp; EU sizing and coordinated full-outfit pairing.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button
                onClick={() => setGuideOpen(true)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: '#B89347', color: '#0A1D33', border: 'none', padding: '12px 22px', borderRadius: 6, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
              >
                <Ruler size={16} /> Find Your Footwear Size
              </button>
              <a
                href="#footwear-catalog"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: 'transparent', color: '#F5F1E8', border: '1px solid #D4B46A', padding: '12px 22px', borderRadius: 6, fontWeight: 600, fontSize: 13, textDecoration: 'none' }}
              >
                Explore All Styles <ArrowRight size={15} />
              </a>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[
              { label: "Men's Footwear", sub: `${byGroup.men?.length || 21} Categories`, grp: 'men' },
              { label: "Women's Footwear", sub: `${byGroup.women?.length || 22} Categories`, grp: 'women' },
              { label: 'Unisex & Casual', sub: `${byGroup.unisex?.length || 10} Categories`, grp: 'unisex' },
              { label: 'Sports & Specialized', sub: `${byGroup.specialized?.length || 12} Categories`, grp: 'specialized' },
            ].map((tile) => (
              <button
                key={tile.grp}
                onClick={() => { setGroup(tile.grp); setCategory('all'); document.getElementById('footwear-catalog')?.scrollIntoView({ behavior: 'smooth' }); }}
                style={{ textAlign: 'left', background: 'rgba(245,241,232,0.06)', border: '1px solid rgba(212,180,106,0.35)', borderRadius: 10, padding: '18px 16px', color: '#F5F1E8', cursor: 'pointer' }}
              >
                <div style={{ fontSize: 15, fontWeight: 700, color: '#D4B46A' }}>{tile.label}</div>
                <div style={{ fontSize: 12, color: '#C2CCD8', marginTop: 4 }}>{tile.sub} →</div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Value strip */}
      <div style={{ background: '#F5F1E8', borderBottom: '1px solid #DDD4C2', padding: '12px 20px' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-around', gap: 12, fontSize: 12.5, color: '#0F2A47', fontWeight: 600 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Ruler size={15} color="#8E6E2F" /> IND / UK / US / EU + Half Sizes</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><ShieldCheck size={15} color="#8E6E2F" /> Manufacturer-Specific Size Charts</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Truck size={15} color="#8E6E2F" /> Pan-India Tracked Shipping</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><RefreshCw size={15} color="#8E6E2F" /> Smart Full-Outfit Pairing</span>
        </div>
      </div>

      {/* Category Browser & Filters */}
      <div id="footwear-catalog" style={{ maxWidth: 1280, margin: '0 auto', padding: '32px 20px' }}>
        {/* Group Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
          {GROUPS.map((g) => (
            <button
              key={g.key}
              onClick={() => { setGroup(g.key); setCategory('all'); }}
              style={{
                padding: '9px 18px', borderRadius: 99, fontSize: 13, fontWeight: 700, cursor: 'pointer',
                background: group === g.key ? '#0F2A47' : '#FFFFFF',
                color: group === g.key ? '#F5F1E8' : '#0F2A47',
                border: `1px solid ${group === g.key ? '#0F2A47' : '#DDD4C2'}`,
              }}
            >
              {g.label}
            </button>
          ))}
        </div>

        {/* Dynamic Category Chips */}
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 10, marginBottom: 18 }}>
          <button
            onClick={() => setCategory('all')}
            style={{
              whiteSpace: 'nowrap', padding: '6px 14px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer',
              background: category === 'all' ? '#B89347' : '#F5F1E8',
              color: category === 'all' ? '#0A1D33' : '#3E4C5E',
              border: '1px solid #DDD4C2',
            }}
          >
            All ({visibleCats.length})
          </button>
          {visibleCats.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.slug)}
              style={{
                whiteSpace: 'nowrap', padding: '6px 14px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                background: category === c.slug ? '#B89347' : '#FFFFFF',
                color: category === c.slug ? '#0A1D33' : '#3E4C5E',
                border: `1px solid ${category === c.slug ? '#8E6E2F' : '#DDD4C2'}`,
              }}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Filter Bar */}
        <div style={{ background: '#FFFFFF', border: '1px solid #DDD4C2', borderRadius: 10, padding: '14px 16px', marginBottom: 24, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700, color: '#0F2A47' }}>
            <SlidersHorizontal size={14} /> Filters:
          </span>
          <select value={size} onChange={(e) => setSize(e.target.value)} style={{ padding: '7px 10px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 12.5 }}>
            <option value="">Size (IND / UK)</option>
            {QUICK_SIZES.map((s) => <option key={s} value={s}>IND/UK {s}</option>)}
          </select>
          <select value={occasion} onChange={(e) => setOccasion(e.target.value)} style={{ padding: '7px 10px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 12.5 }}>
            <option value="">Occasion</option>
            {attrValues('occasion').map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
          </select>
          <select value={material} onChange={(e) => setMaterial(e.target.value)} style={{ padding: '7px 10px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 12.5 }}>
            <option value="">Material</option>
            {attrValues('upper_material').map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
          </select>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, color: '#3E4C5E' }}>
            <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} /> In Stock Only
          </label>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
            <select value={sort} onChange={(e) => setSort(e.target.value)} style={{ padding: '7px 10px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 12.5 }}>
              <option value="recommended">Recommended</option>
              <option value="newest">New Arrivals</option>
              <option value="bestselling">Bestselling</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
            <button
              onClick={() => setGuideOpen(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 12px', borderRadius: 6, border: '1px solid #B89347', background: '#F6EFE0', color: '#0F2A47', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              <Ruler size={13} /> Size Guide
            </button>
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#5A6472' }}>Loading Dwarkesh Footwear collection...</div>
        ) : products.length === 0 ? (
          <div style={{ background: '#FFFFFF', border: '1px solid #DDD4C2', borderRadius: 12, padding: 44, textAlign: 'center' }}>
            <h3 style={{ color: '#0F2A47', margin: '0 0 8px' }}>No Footwear Listings Published in This Filter Yet</h3>
            <p style={{ color: '#5A6472', fontSize: 13.5, maxWidth: 520, margin: '0 auto 18px' }}>
              All {homeData?.all_categories?.length || 65} footwear categories and international IND/UK/US/EU size matrices are live and ready. Add footwear products from <strong>Admin → Footwear Studio</strong> or adjust filters above.
            </p>
            <button
              onClick={() => { setGroup('all'); setCategory('all'); setSize(''); setOccasion(''); setMaterial(''); setInStock(false); }}
              style={{ padding: '9px 18px', borderRadius: 6, background: '#0F2A47', color: '#F5F1E8', border: 'none', fontWeight: 600, cursor: 'pointer' }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 18 }}>
            {products.map((p) => {
              const price = Number(p.effective_price || p.price || 0);
              const mrp = Number(p.mrp || p.price || 0);
              const sizes = [...new Set((p.variants || []).map((v) => v.size_ind || v.size).filter(Boolean))];
              return (
                <Link key={p.id} to={`/product/${p.id}`} style={{ textDecoration: 'none', background: '#FFFFFF', border: '1px solid #DDD4C2', borderRadius: 10, overflow: 'hidden', color: 'inherit', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ aspectRatio: '4/3', background: '#F5F1E8', overflow: 'hidden', position: 'relative' }}>
                    <img src={p.primary_image || '/og-image.jpg'} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    {Number(p.discount_percent || 0) > 0 && (
                      <span style={{ position: 'absolute', top: 8, left: 8, background: '#0F2A47', color: '#D4B46A', fontSize: 10.5, fontWeight: 700, padding: '3px 8px', borderRadius: 4 }}>
                        {Math.round(Number(p.discount_percent))}% OFF
                      </span>
                    )}
                  </div>
                  <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 5, flex: 1 }}>
                    <div style={{ fontSize: 10.5, letterSpacing: '0.1em', color: '#8E6E2F', fontWeight: 700, textTransform: 'uppercase' }}>
                      {p.brand_name || p.category_name || 'Footwear'}
                    </div>
                    <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0F2A47', lineHeight: 1.3 }}>{p.title}</div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 2 }}>
                      <span style={{ fontSize: 16, fontWeight: 800, color: '#0F2A47' }}>₹{price.toLocaleString('en-IN')}</span>
                      {mrp > price && <span style={{ fontSize: 12, color: '#8A94A3', textDecoration: 'line-through' }}>₹{mrp.toLocaleString('en-IN')}</span>}
                    </div>
                    {sizes.length > 0 && (
                      <div style={{ fontSize: 11, color: '#5A6472', marginTop: 'auto', paddingTop: 6 }}>
                        Sizes (IND/UK): {sizes.slice(0, 6).join(', ')}{sizes.length > 6 ? '…' : ''}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <FootwearSizeGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} gender={group === 'women' ? 'women' : 'men'} user={user} />
    </div>
  );
}
