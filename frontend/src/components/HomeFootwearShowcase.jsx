import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Ruler, Footprints, Sparkles, ShieldCheck } from 'lucide-react';
import api from '../utils/api';
import FootwearSizeGuideModal from './FootwearSizeGuideModal';

const FEATURE_TILES = [
  { group: 'men', title: 'Casual & Sneakers', subtitle: 'Everyday low-tops, runners & slip-ons', slug: 'men-sneakers', tag: "MEN'S" },
  { group: 'men', title: 'Formal & Oxford', subtitle: 'Derby, Oxford, Brogues & office leather', slug: 'men-oxford-shoes', tag: 'FORMAL' },
  { group: 'men', title: 'Loafers & Boots', subtitle: 'Chelsea boots, ankle boots & suede loafers', slug: 'men-loafers', tag: 'SIGNATURE' },
  { group: 'men', title: 'Sports & Running', subtitle: 'Running, walking, gym & cricket performance', slug: 'men-running-shoes', tag: 'ACTIVE' },
  { group: 'women', title: 'Heels & Wedges', subtitle: 'High, block, kitten heels & wedges', slug: 'women-heels', tag: "WOMEN'S" },
  { group: 'women', title: 'Flats & Ballerinas', subtitle: 'All-day comfort flats & dress sandals', slug: 'women-ballerinas', tag: 'EVERYDAY' },
  { group: 'unisex', title: 'Slides, Sandals & Clogs', subtitle: 'Unisex slides, flip-flops & comfort clogs', slug: 'unisex-clogs', tag: 'UNISEX' },
  { group: 'specialized', title: 'Ethnic, Juttis & Wedding', subtitle: 'Handcrafted mojaris, juttis & festive wear', slug: 'men-mojaris', tag: 'HERITAGE' },
];

const GROUP_TABS = [
  { key: 'all', label: 'All Footwear' },
  { key: 'men', label: "Men's" },
  { key: 'women', label: "Women's" },
  { key: 'unisex', label: 'Unisex' },
  { key: 'specialized', label: 'Specialized' },
];

export default function HomeFootwearShowcase({ user = null }) {
  const [data, setData] = useState(null);
  const [activeGroup, setActiveGroup] = useState('all');
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    api.get('/footwear/home').then((r) => setData(r.data)).catch(() => {});
  }, []);

  const byGroup = data?.categories_by_group || { men: [], women: [], unisex: [], specialized: [] };
  const allCats = data?.all_categories || [];
  const featuredProds = data?.collections?.featured?.length
    ? data.collections.featured
    : (data?.collections?.new_arrivals || []);

  const visibleTiles = activeGroup === 'all'
    ? FEATURE_TILES
    : FEATURE_TILES.filter((t) => t.group === activeGroup);

  const visibleChips = activeGroup === 'all'
    ? allCats.slice(0, 18)
    : (byGroup[activeGroup] || []).slice(0, 18);

  return (
    <section
      style={{
        background: 'linear-gradient(155deg, #0F2A47 0%, #0A1D33 65%, #122E4D 100%)',
        padding: 'clamp(40px, 6vw, 72px) 0',
        borderTop: '3px solid #B89347',
        borderBottom: '3px solid #B89347',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Subtle architectural gold grid accent */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'radial-gradient(rgba(212,180,106,0.09) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          pointerEvents: 'none',
        }}
      />

      <div className="wrap" style={{ position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 18, marginBottom: 'clamp(22px, 3vw, 32px)' }}>
          <div style={{ maxWidth: 640 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 12px', borderRadius: 999, background: 'rgba(184,147,71,0.16)', border: '1px solid rgba(212,180,106,0.5)', marginBottom: 12 }}>
              <Footprints size={13} color="#D4B46A" />
              <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.2em', color: '#D4B46A', textTransform: 'uppercase' }}>
                DEDICATED FOOTWEAR DEPARTMENT · {allCats.length || 65}+ STYLES
              </span>
            </div>
            <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(26px, 4vw, 40px)', fontWeight: 700, color: '#F5F1E8', lineHeight: 1.15, margin: 0, letterSpacing: '-0.01em' }}>
              Shoes &amp; Footwear Studio
            </h2>
            <p style={{ color: '#C2CCD8', fontSize: 'clamp(13px, 1.5vw, 15px)', lineHeight: 1.6, margin: '8px 0 0' }}>
              Explore every shoe category in one place — Men&apos;s, Women&apos;s, Unisex, Sports &amp; Wedding Ethnic with IND / UK / US / EU sizing and full-outfit matching.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '11px 18px', borderRadius: 8, background: 'transparent', color: '#D4B46A', border: '1.5px solid #B89347', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              <Ruler size={15} /> Find Your Size
            </button>
            <Link
              to="/footwear"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 22px', borderRadius: 8, background: '#B89347', color: '#0A1D33', fontSize: 12.5, fontWeight: 800, textDecoration: 'none', whiteSpace: 'nowrap' }}
            >
              Explore All Footwear <ArrowRight size={15} />
            </Link>
          </div>
        </div>

        {/* Interactive Group Tabs */}
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6, marginBottom: 20 }}>
          {GROUP_TABS.map((t) => {
            const active = activeGroup === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveGroup(t.key)}
                style={{
                  whiteSpace: 'nowrap', padding: '8px 18px', borderRadius: 999, fontSize: 12.5, fontWeight: 700,
                  background: active ? '#F5F1E8' : 'rgba(245,241,232,0.08)',
                  color: active ? '#0F2A47' : '#E5DFD2',
                  border: `1px solid ${active ? '#F5F1E8' : 'rgba(212,180,106,0.3)'}`,
                  cursor: 'pointer', transition: 'all 0.2s',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Unique Architectural Footwear Type Cards (responsive 1 -> 2 -> 4 columns) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14, marginBottom: 24 }}>
          {visibleTiles.map((tile) => (
            <Link
              key={tile.slug}
              to={`/footwear?category=${tile.slug}`}
              style={{
                textDecoration: 'none',
                background: 'linear-gradient(145deg, rgba(245,241,232,0.09) 0%, rgba(245,241,232,0.04) 100%)',
                border: '1px solid rgba(212,180,106,0.32)',
                borderRadius: 12,
                padding: '20px 18px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: 132,
                color: '#F5F1E8',
                transition: 'transform 0.2s, border-color 0.2s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#D4B46A'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(212,180,106,0.32)'; e.currentTarget.style.transform = 'translateY(0)'; }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: '0.18em', color: '#D4B46A', textTransform: 'uppercase' }}>{tile.tag}</span>
                  <Sparkles size={14} color="#D4B46A" opacity={0.8} />
                </div>
                <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 18, fontWeight: 700, color: '#F5F1E8', lineHeight: 1.25 }}>
                  {tile.title}
                </div>
                <div style={{ fontSize: 12, color: '#C2CCD8', marginTop: 6, lineHeight: 1.45 }}>
                  {tile.subtitle}
                </div>
              </div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#D4B46A', marginTop: 14, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                Shop Now <ArrowRight size={13} />
              </div>
            </Link>
          ))}
        </div>

        {/* All Shoe Sub-Types Strip (scrollable on mobile, wrapping neatly on desktop) */}
        {visibleChips.length > 0 && (
          <div style={{ background: 'rgba(10,29,51,0.55)', border: '1px solid rgba(212,180,106,0.22)', borderRadius: 10, padding: '14px 16px', marginBottom: featuredProds.length ? 26 : 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.16em', color: '#D4B46A', textTransform: 'uppercase' }}>
                Quick Browse All Footwear Types
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#C2CCD8' }}>
                <ShieldCheck size={13} color="#D4B46A" /> IND · UK · US · EU + Half Sizes
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {visibleChips.map((c) => (
                <Link
                  key={c.id}
                  to={`/footwear?category=${c.slug}`}
                  style={{
                    fontSize: 12, fontWeight: 600, color: '#F5F1E8',
                    background: 'rgba(245,241,232,0.08)', border: '1px solid rgba(212,180,106,0.28)',
                    padding: '6px 12px', borderRadius: 999, textDecoration: 'none', whiteSpace: 'nowrap',
                  }}
                >
                  {c.name}
                </Link>
              ))}
              <Link
                to="/footwear"
                style={{ fontSize: 12, fontWeight: 700, color: '#0A1D33', background: '#D4B46A', padding: '6px 14px', borderRadius: 999, textDecoration: 'none', whiteSpace: 'nowrap' }}
              >
                View All {allCats.length} Types →
              </Link>
            </div>
          </div>
        )}

        {/* Featured Live Footwear Products (shows automatically once published via Admin) */}
        {featuredProds.length > 0 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 20, fontWeight: 700, color: '#F5F1E8', margin: 0 }}>
                Featured Footwear Drops
              </h3>
              <Link to="/footwear" style={{ color: '#D4B46A', fontSize: 12.5, fontWeight: 700, textDecoration: 'none' }}>
                See Full Catalog →
              </Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 14 }}>
              {featuredProds.slice(0, 4).map((p) => {
                const price = Number(p.effective_price || p.price || 0);
                const mrp = Number(p.mrp || p.price || 0);
                return (
                  <Link
                    key={p.id}
                    to={`/product/${p.id}`}
                    style={{ textDecoration: 'none', background: '#FAF8F3', borderRadius: 10, overflow: 'hidden', color: '#0F2A47', border: '1px solid rgba(212,180,106,0.4)', display: 'flex', flexDirection: 'column' }}
                  >
                    <div style={{ aspectRatio: '4/3', background: '#F5F1E8', overflow: 'hidden' }}>
                      <img src={p.primary_image || '/og-image.jpg'} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div style={{ padding: 12 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', color: '#8E6E2F', textTransform: 'uppercase' }}>{p.category_name || 'Footwear'}</div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F2A47', marginTop: 3, lineHeight: 1.3 }}>{p.title}</div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 6 }}>
                        <span style={{ fontSize: 15, fontWeight: 800 }}>₹{price.toLocaleString('en-IN')}</span>
                        {mrp > price && <span style={{ fontSize: 11.5, color: '#8A94A3', textDecoration: 'line-through' }}>₹{mrp.toLocaleString('en-IN')}</span>}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <FootwearSizeGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} gender={activeGroup === 'women' ? 'women' : 'men'} user={user} />
    </section>
  );
}
