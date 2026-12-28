import { useState, useEffect, useMemo } from 'react';
import { Search, ShoppingBag, Heart, Ruler, SlidersHorizontal, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { FOOTWEAR_WHOLE_SIZES, BRAND_NAME, OPERATION_PARTNER } from '../config/themes';
import { formatINR, resolveImageUrl, effectivePriceOf } from '../utils/format';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';

export default function CatalogPage() {
  const { isAdmin } = useAuth();
  const { setQuickViewProduct, addToBag, toggleWishlist, isWishlisted, openSizeGuide } = useStore();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [group, setGroup] = useState('all');
  const [categorySlug, setCategorySlug] = useState('');
  const [sizeFilter, setSizeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get('/footwear/categories').catch(() => ({ data: { categories: [] } })),
      api.get('/footwear/products', { params: { limit: 100 } }).catch(() => ({ data: { products: [] } })),
    ]).then(([cRes, pRes]) => {
      setCategories(Array.isArray(cRes.data?.categories) ? cRes.data.categories : []);
      const rows = Array.isArray(pRes.data?.products) ? pRes.data.products : [];
      setProducts(rows);
    }).finally(() => setLoading(false));
  }, []);

  const visibleCats = useMemo(() => {
    if (group === 'all') return categories;
    return categories.filter((c) => c.footwear_group === group || c.gender === group);
  }, [categories, group]);

  const filtered = useMemo(() => {
    let list = [...products];
    if (group !== 'all') {
      list = list.filter((p) => p.footwear_group === group || p.gender === group);
    }
    if (categorySlug) {
      list = list.filter((p) => p.category_slug === categorySlug);
    }
    if (sizeFilter) {
      list = list.filter((p) => (p.variants || []).some((v) => String(v.size_uk || v.size_ind || v.size) === sizeFilter && Number(v.stock || 0) > 0));
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((p) => `${p.title} ${p.category_name || ''} ${p.primary_colour || ''}`.toLowerCase().includes(q));
    }
    if (sort === 'price_asc') list.sort((a, b) => effectivePriceOf(a) - effectivePriceOf(b));
    else if (sort === 'price_desc') list.sort((a, b) => effectivePriceOf(b) - effectivePriceOf(a));
    else list.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    return list;
  }, [products, group, categorySlug, sizeFilter, search, sort]);

  return (
    <div className="studio-page">
      <div className="studio-container">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.16em', color: '#8E6E2F', textTransform: 'uppercase' }}>
              {BRAND_NAME}
            </div>
            <h1 style={{ fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.05, marginTop: 4 }}>
              Footwear Catalogue
            </h1>
            <p style={{ fontSize: 13.5, color: '#4b5563', marginTop: 6 }}>
              {filtered.length} footwear styles synced live with warehouse, POS &amp; international IND/UK/US/EU sizing.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn-outline" onClick={() => openSizeGuide(null)}>
              <Ruler size={14} /> Find Your Size
            </button>
            <Link to="/admin" className="btn-gold">
              <SlidersHorizontal size={14} /> {isAdmin ? 'Manage Shoes' : 'Upload New Shoe'}
            </Link>
          </div>
        </div>

        {/* Filter Bar */}
        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e5dec9', padding: 16, marginBottom: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[['all', 'All Footwear'], ['men', 'Men'], ['women', 'Women'], ['unisex', 'Unisex'], ['specialized', 'Sports & Specialized']].map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className={group === k ? 'btn-navy' : 'btn-outline'}
                  style={{ padding: '7px 14px', fontSize: 12 }}
                  onClick={() => { setGroup(k); setCategorySlug(''); }}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                <input className="dwk-input" style={{ paddingLeft: 32, width: 210 }} placeholder="Search sneakers, loafers..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <select className="dwk-input" style={{ width: 155 }} value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="newest">Newest Arrivals</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Size Filter Chips */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: '#6b7280', marginRight: 4 }}>IND / UK Size:</span>
            <button
              type="button"
              onClick={() => setSizeFilter('')}
              style={{
                padding: '4px 10px', borderRadius: 99, fontSize: 11.5, fontWeight: 700,
                background: !sizeFilter ? '#0F2A47' : '#FAF7F0', color: !sizeFilter ? '#F5F1E8' : '#0F2A47',
                border: '1px solid #d7ceb9',
              }}
            >
              All
            </button>
            {FOOTWEAR_WHOLE_SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSizeFilter(sizeFilter === sz ? '' : sz)}
                style={{
                  padding: '4px 10px', borderRadius: 99, fontSize: 11.5, fontWeight: 700,
                  background: sizeFilter === sz ? '#0F2A47' : '#FAF7F0', color: sizeFilter === sz ? '#D4B46A' : '#0F2A47',
                  border: '1px solid #d7ceb9',
                }}
              >
                {sz}
              </button>
            ))}
          </div>

          {/* Category Chips */}
          {visibleCats.length > 0 && (
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
              <button
                type="button"
                onClick={() => setCategorySlug('')}
                style={{
                  flex: 'none', padding: '5px 12px', borderRadius: 99, fontSize: 11.5, fontWeight: 600,
                  background: !categorySlug ? '#B89347' : '#fff', color: '#0F2A47', border: '1px solid #d7ceb9',
                }}
              >
                All Categories ({visibleCats.length})
              </button>
              {visibleCats.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategorySlug(categorySlug === c.slug ? '' : c.slug)}
                  style={{
                    flex: 'none', padding: '5px 12px', borderRadius: 99, fontSize: 11.5, fontWeight: 600,
                    background: categorySlug === c.slug ? '#B89347' : '#fff', color: '#0F2A47', border: '1px solid #d7ceb9',
                  }}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '64px 0', color: '#6b7280', fontWeight: 600 }}>Loading live footwear catalogue...</div>
        ) : filtered.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e5dec9', padding: '56px 24px', textAlign: 'center' }}>
            <h3 style={{ fontSize: 18, fontWeight: 700 }}>No live footwear matched your filter yet</h3>
            <p style={{ fontSize: 13.5, color: '#6b7280', marginTop: 6 }}>
              Upload your first sneakers, loafers, boots, or heels directly in the Footwear Studio Admin.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              <button type="button" className="btn-outline" onClick={() => { setGroup('all'); setCategorySlug(''); setSizeFilter(''); setSearch(''); }}>
                Reset Filters
              </button>
              <Link to="/admin" className="btn-gold">
                Upload Footwear <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))', gap: 18 }}>
            {filtered.map((p) => {
              const firstVar = (p.variants || []).find((v) => Number(v.stock || 0) > 0) || p.variants?.[0];
              return (
                <div
                  key={p.id}
                  style={{
                    background: '#fff', borderRadius: 16, border: '1px solid #e5dec9', overflow: 'hidden',
                    display: 'flex', flexDirection: 'column', transition: 'transform 0.2s, box-shadow 0.2s',
                  }}
                >
                  <div
                    onClick={() => setQuickViewProduct(p)}
                    style={{ position: 'relative', height: 225, background: '#FAF7F0', padding: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <img
                      src={resolveImageUrl(p.primary_image) || 'https://placehold.co/320x220/FAF7F0/0F2A47?text=SHOE'}
                      alt={p.title}
                      style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                    />
                    {Number(p.discount_percent || 0) > 0 && (
                      <span style={{ position: 'absolute', top: 10, left: 10, fontSize: 10.5, fontWeight: 700, padding: '3px 8px', borderRadius: 99, background: '#0F2A47', color: '#D4B46A' }}>
                        -{p.discount_percent}%
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); toggleWishlist(p); }}
                      style={{ position: 'absolute', top: 10, right: 10, width: 32, height: 32, borderRadius: '50%', background: '#fff', display: 'grid', placeItems: 'center', border: '1px solid #e5dec9' }}
                    >
                      <Heart size={14} fill={isWishlisted(p.id) ? '#dc2626' : 'none'} color={isWishlisted(p.id) ? '#dc2626' : '#0F2A47'} />
                    </button>
                  </div>

                  <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#8E6E2F', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      {p.category_name || 'Footwear'} · {p.gender || 'Unisex'}
                    </div>
                    <h3
                      onClick={() => setQuickViewProduct(p)}
                      style={{ fontSize: 15, fontWeight: 700, cursor: 'pointer', lineHeight: 1.25 }}
                    >
                      {p.title}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                      <strong style={{ fontSize: 17 }}>{formatINR(effectivePriceOf(p))}</strong>
                      {Number(p.discount_percent || 0) > 0 && (
                        <span style={{ fontSize: 12, color: '#9ca3af', textDecoration: 'line-through' }}>{formatINR(p.price)}</span>
                      )}
                    </div>
                    {(p.variants || []).length > 0 && (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 2 }}>
                        {[...new Set((p.variants || []).map((v) => v.size_uk || v.size))].slice(0, 6).map((sz) => (
                          <span key={sz} style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 5, background: '#FAF7F0', border: '1px solid #e5dec9' }}>
                            UK {sz}
                          </span>
                        ))}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 10 }}>
                      <button type="button" className="btn-outline" style={{ flex: 1, padding: '7px 10px', fontSize: 12 }} onClick={() => setQuickViewProduct(p)}>
                        Details &amp; Sizes
                      </button>
                      <button
                        type="button"
                        className="btn-navy"
                        style={{ padding: '7px 12px' }}
                        onClick={async () => {
                          await addToBag({
                            product_id: p.id,
                            variant_id: firstVar?.id,
                            title: p.title,
                            size: firstVar?.size_uk ? `UK ${firstVar.size_uk}` : (firstVar?.size || 'UK 8'),
                            color: firstVar?.color || p.primary_colour || '',
                            price: effectivePriceOf(p),
                            image_url: p.primary_image,
                          });
                          toast.success(`Added ${p.title} to bag`);
                        }}
                      >
                        <ShoppingBag size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <footer style={{ marginTop: 48, paddingTop: 20, borderTop: '1px solid #dfd5bc', textAlign: 'center', fontSize: 12, color: '#6b7280' }}>
          <strong style={{ color: '#0F2A47' }}>{BRAND_NAME}</strong> · Operation Partner: {OPERATION_PARTNER}
        </footer>
      </div>
    </div>
  );
}
