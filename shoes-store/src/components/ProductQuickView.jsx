import { useState, useEffect } from 'react';
import { X, ShoppingBag, Heart, Ruler, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useStore } from '../context/StoreContext';
import { formatINR, resolveImageUrl, effectivePriceOf } from '../utils/format';

export default function ProductQuickView() {
  const { quickViewProduct, setQuickViewProduct, addToBag, setBagOpen, openSizeGuide, toggleWishlist, isWishlisted } = useStore();
  const [detail, setDetail] = useState(null);
  const [selColor, setSelColor] = useState('');
  const [selVariant, setSelVariant] = useState(null);
  const [activeImg, setActiveImg] = useState('');
  const [outfits, setOutfits] = useState([]);

  useEffect(() => {
    if (!quickViewProduct?.id) {
      setDetail(null);
      return;
    }
    setOutfits([]);
    api.get(`/products/${quickViewProduct.id}`)
      .then((r) => {
        const d = r.data;
        setDetail(d);
        const imgs = d.images || [];
        setActiveImg(imgs[0]?.image_url || d.primary_image || quickViewProduct.primary_image || '');
        const firstCol = d.colours?.[0]?.color_name || d.variants?.[0]?.color || '';
        setSelColor(firstCol);
        const firstVar = (d.variants || []).find((v) => Number(v.stock) > 0) || d.variants?.[0] || null;
        setSelVariant(firstVar);
      })
      .catch(() => setDetail(quickViewProduct));

    api.get(`/recommendations/outfits/${quickViewProduct.id}`)
      .then((r) => setOutfits(Array.isArray(r.data?.outfits) ? r.data.outfits.slice(0, 2) : []))
      .catch(() => {});
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const p = detail || quickViewProduct;
  const variants = p.variants || [];
  const colours = p.colours || [];
  const filteredVars = selColor
    ? variants.filter((v) => String(v.color || '').toLowerCase() === selColor.toLowerCase())
    : variants;
  const displayVars = filteredVars.length ? filteredVars : variants;
  const imgs = p.images || [];

  const handleAdd = async () => {
    if (!selVariant && variants.length > 0) {
      return toast.error('Select a footwear size first');
    }
    const ok = await addToBag({
      product_id: p.id,
      variant_id: selVariant?.id,
      title: p.title,
      size: selVariant?.size_uk ? `UK ${selVariant.size_uk}${selVariant.size_eu ? ` / EU ${selVariant.size_eu}` : ''}` : (selVariant?.size || 'UK 8'),
      color: selVariant?.color || selColor || p.primary_colour || '',
      price: selVariant?.selling_price || effectivePriceOf(p),
      image_url: activeImg || p.primary_image,
      quantity: 1,
    });
    if (ok) {
      toast.success(`Added ${p.title} to bag`);
      setQuickViewProduct(null);
      setBagOpen(true);
    }
  };

  return (
    <div className="overlay-backdrop" onClick={() => setQuickViewProduct(null)}>
      <div className="drawer-panel" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ background: '#0F2A47', color: '#F5F1E8', padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#D4B46A' }}>
            {p.category_name || 'Footwear Detail'}
          </div>
          <button type="button" onClick={() => setQuickViewProduct(null)} style={{ color: '#F5F1E8', padding: 4 }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #e5dec9', padding: 14, textAlign: 'center' }}>
            <img
              src={resolveImageUrl(activeImg || p.primary_image) || 'https://placehold.co/420x280/F5F1E8/0F2A47?text=SHOE'}
              alt={p.title}
              style={{ width: '100%', height: 240, objectFit: 'contain' }}
            />
            {imgs.length > 1 && (
              <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 10, flexWrap: 'wrap' }}>
                {imgs.slice(0, 6).map((im) => (
                  <button
                    key={im.id || im.image_url}
                    type="button"
                    onClick={() => setActiveImg(im.image_url)}
                    style={{
                      width: 48, height: 48, borderRadius: 8, padding: 2, background: '#FAF7F0',
                      border: activeImg === im.image_url ? '2px solid #0F2A47' : '1px solid #d7ceb9',
                    }}
                  >
                    <img src={resolveImageUrl(im.image_url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.15 }}>{p.title}</h2>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 6 }}>
              <span style={{ fontSize: 22, fontWeight: 700 }}>{formatINR(effectivePriceOf(p))}</span>
              {Number(p.discount_percent || 0) > 0 && (
                <>
                  <span style={{ fontSize: 14, color: '#9ca3af', textDecoration: 'line-through' }}>{formatINR(p.price)}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#15803d' }}>{p.discount_percent}% OFF</span>
                </>
              )}
            </div>
            {p.description && <p style={{ fontSize: 13, color: '#4b5563', marginTop: 8, lineHeight: 1.5 }}>{p.description}</p>}
          </div>

          {colours.length > 0 && (
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
                Colour: {selColor}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {colours.map((c) => (
                  <button
                    key={c.color_name}
                    type="button"
                    onClick={() => setSelColor(c.color_name)}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 11px', borderRadius: 99, fontSize: 12, fontWeight: 600,
                      border: selColor === c.color_name ? '2px solid #0F2A47' : '1px solid #d7ceb9', background: '#fff',
                    }}
                  >
                    <span style={{ width: 12, height: 12, borderRadius: '50%', background: c.color_hex || '#111827', border: '1px solid rgba(0,0,0,0.2)' }} />
                    {c.color_name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Select Size (IND / UK / US / EU)
              </span>
              <button
                type="button"
                onClick={() => openSizeGuide(p.id)}
                style={{ fontSize: 12, fontWeight: 700, color: '#8E6E2F', display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'underline' }}
              >
                <Ruler size={13} /> Size Guide
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {displayVars.map((v) => {
                const oos = Number(v.stock || 0) <= 0;
                const active = selVariant?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={oos}
                    onClick={() => setSelVariant(v)}
                    style={{
                      minWidth: 74, padding: '8px 10px', borderRadius: 10, opacity: oos ? 0.45 : 1,
                      border: active ? '2px solid #0F2A47' : '1px solid #d7ceb9',
                      background: active ? '#0F2A47' : '#fff',
                      color: active ? '#F5F1E8' : '#0F2A47',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1.15,
                    }}
                  >
                    <strong style={{ fontSize: 12.5 }}>{v.size_uk ? `UK ${v.size_uk}` : v.size}</strong>
                    {(v.size_eu || v.size_us) && (
                      <span style={{ fontSize: 9.5, opacity: 0.78, marginTop: 2 }}>
                        {v.size_eu ? `EU ${v.size_eu}` : ''}{v.size_us ? ` · US ${v.size_us}` : ''}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {outfits.length > 0 && (
            <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5dec9', padding: 12 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 8 }}>
                <Sparkles size={13} color="#B89347" /> Complete Outfit Pairings
              </div>
              {outfits.map((o, idx) => (
                <div key={idx} style={{ fontSize: 12.5, padding: '6px 0', borderTop: idx ? '1px solid #f0eadc' : 'none', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{o.name || `Look 0${idx + 1}`}: {(o.items || []).map((i) => i.title).slice(0, 3).join(' + ')}</span>
                  <strong>{formatINR(o.total_price || 0)}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ padding: 16, borderTop: '1px solid #e5dec9', background: '#fff', display: 'flex', gap: 10 }}>
          <button type="button" className="btn-outline" onClick={() => toggleWishlist(p)}>
            <Heart size={15} fill={isWishlisted(p.id) ? '#dc2626' : 'none'} color={isWishlisted(p.id) ? '#dc2626' : '#0F2A47'} />
          </button>
          <button type="button" className="btn-navy" style={{ flex: 1 }} onClick={handleAdd}>
            <ShoppingBag size={15} /> Add to Bag · {formatINR(effectivePriceOf(p))}
          </button>
        </div>
      </div>
    </div>
  );
}
