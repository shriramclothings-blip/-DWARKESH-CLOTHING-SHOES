import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Cloud, Grip, Leaf, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import {
  THEMES, applyTheme, inferThemeForProduct, SHOWCASE_FALLBACK_SHOES,
  FREE_SHIPPING_THRESHOLD, BRAND_SHORT, OPERATION_PARTNER,
} from '../config/themes';
import { formatINR, hfUrl, resolveImageUrl, effectivePriceOf } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import HexagonBadge from '../components/HexagonBadge';

function CutoutImage({ shoe, width = 1600, contain = false }) {
  const [x0, y0, x1, y1] = shoe.bbox;
  const bw = x1 - x0;
  const bh = y1 - y0;
  const ar = (bw * shoe.w) / (bh * shoe.h);

  const imgStyle = {
    position: 'absolute',
    width: `${100 / bw}%`,
    height: `${100 / bh}%`,
    left: `${(-x0 / bw) * 100}%`,
    top: `${(-y0 / bh) * 100}%`,
    maxWidth: 'none',
    userSelect: 'none',
    pointerEvents: 'none',
  };

  if (contain) {
    return (
      <div style={{ position: 'relative', width: '100%', paddingTop: `${100 / ar}%`, overflow: 'hidden' }}>
        <img src={hfUrl(shoe.url, width)} alt="" decoding="async" style={imgStyle} />
      </div>
    );
  }
  return (
    <div className="fit">
      <img src={hfUrl(shoe.url, width)} alt={shoe.modelName} decoding="async" className="cutout" style={imgStyle} />
    </div>
  );
}

function normalizeLiveProduct(p, idx) {
  const themeKey = inferThemeForProduct(p, idx);
  return {
    id: p.id,
    isLive: true,
    raw: p,
    key: themeKey,
    modelName: String(p.title || 'Dwarkesh Pair').slice(0, 22),
    fullTitle: p.title || 'Dwarkesh Pair',
    colorName: p.primary_colour || THEMES[themeKey]?.label || 'Signature',
    price: effectivePriceOf(p),
    category: (p.category_name || p.footwear_group || 'FOOTWEAR').toUpperCase().slice(0, 14),
    imageUrl: resolveImageUrl(p.primary_image || p.image_url || ''),
    isCutout: false,
    isNew: Boolean(Array.isArray(p.display_sections) && p.display_sections.includes('footwear_new')),
    cushion: p.sole_material || p.specifications?.sole_material || 'Comfortfoam sole',
    upper: p.upper_material || p.specifications?.upper_material || 'Premium upper',
    eco: p.closure_type || p.specifications?.closure_type || 'Dwarkesh craft',
    desc: p.description || 'Crafted for all-day comfort and coordinated styling across DWARKESH CLOTHING & SHOES.',
    defaultVariant: (p.variants || []).find((v) => Number(v.stock || 0) > 0) || p.variants?.[0] || null,
  };
}

export default function FootwearStage() {
  const { user } = useAuth();
  const {
    bagCount, bagSubtotal, freeShipPct, freeShipUnlocked,
    addToBag, setBagOpen, openSizeGuide, toggleWishlist, isWishlisted, setQuickViewProduct,
  } = useStore();

  const [liveProducts, setLiveProducts] = useState([]);
  const [sourceMode, setSourceMode] = useState('auto'); // 'auto' | 'showcase' | 'live'
  const [cur, setCur] = useState(5);
  const [animDir, setAnimDir] = useState(1);
  const [swapping, setSwapping] = useState(false);

  const stageRef = useRef(null);
  const shoeWrapRef = useRef(null);
  const shoeFloatRef = useRef(null);
  const shadowRef = useRef(null);
  const bagKeyRef = useRef(null);
  const trackRef = useRef(null);
  const railRef = useRef(null);
  const pillRef = useRef(null);
  const thumbRefs = useRef([]);
  const autoRef = useRef(null);
  const lastStepRef = useRef(0);

  // Lock body scroll on desktop stage
  useEffect(() => {
    document.body.classList.add('stage-lock');
    return () => document.body.classList.remove('stage-lock');
  }, []);

  // Fetch live footwear products from production Render API
  useEffect(() => {
    api.get('/footwear/home')
      .then((r) => {
        const cols = r.data?.collections || {};
        const merged = [
          ...(cols.featured || []),
          ...(cols.new_arrivals || []),
          ...(cols.trending || []),
          ...(cols.casual || []),
          ...(cols.sports || []),
          ...(cols.formal || []),
          ...(cols.traditional || []),
        ];
        const unique = [];
        const seen = new Set();
        for (const p of merged) {
          if (!p?.id || seen.has(p.id)) continue;
          if (!p.primary_image) continue;
          seen.add(p.id);
          unique.push(normalizeLiveProduct(p, unique.length));
        }
        setLiveProducts(unique);
      })
      .catch(() => {});
  }, []);

  const showcaseItems = useMemo(() => {
    const fallbacks = SHOWCASE_FALLBACK_SHOES.map((s) => ({
      ...s,
      id: `studio-${s.key}`,
      isLive: false,
      isCutout: true,
      fullTitle: `${s.modelName} — ${s.colorName}`,
      imageUrl: hfUrl(s.url, 1600),
    }));
    if (sourceMode === 'showcase') return fallbacks;
    if (sourceMode === 'live' && liveProducts.length) return liveProducts;
    // Auto: prioritize live DB footwear products, then showcase studio editions so stage always shines
    if (liveProducts.length >= 4) return liveProducts;
    if (liveProducts.length > 0) return [...liveProducts, ...fallbacks];
    return fallbacks;
  }, [liveProducts, sourceMode]);

  // Clamp index safely
  const safeIdx = showcaseItems.length ? Math.min(cur, showcaseItems.length - 1) : 0;
  const active = showcaseItems[safeIdx] || SHOWCASE_FALLBACK_SHOES[5];

  // Apply colourway theme smoothly whenever active shoe changes
  useEffect(() => {
    applyTheme(active.key, false);
  }, [active.key]);

  // Position thumbnail rail & sliding white active pill
  const positionPill = useCallback((idx) => {
    const t = thumbRefs.current[idx];
    const rail = railRef.current;
    const track = trackRef.current;
    const pill = pillRef.current;
    if (!t || !rail || !track || !pill) return;
    const cs = getComputedStyle(rail);
    const view = rail.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const max = Math.max(0, track.scrollWidth - view);
    const off = Math.min(max, Math.max(0, t.offsetLeft + t.offsetWidth / 2 - view / 2));
    track.style.transform = `translateX(${-off}px)`;
    const x = t.offsetLeft + t.offsetWidth / 2 - pill.offsetWidth / 2;
    pill.style.transform = `translateX(${x}px)`;
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => positionPill(safeIdx));
    const onResize = () => positionPill(safeIdx);
    window.addEventListener('resize', onResize);
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', onResize); };
  }, [safeIdx, showcaseItems.length, positionPill]);

  const stopAuto = useCallback(() => {
    if (autoRef.current) { clearInterval(autoRef.current); autoRef.current = null; }
  }, []);

  const goTo = useCallback((nextIdx, manual = true) => {
    if (manual) stopAuto();
    const len = showcaseItems.length;
    if (!len) return;
    const target = ((nextIdx % len) + len) % len;
    if (target === safeIdx) return;
    setAnimDir(target > safeIdx ? 1 : -1);
    setSwapping(true);
    setTimeout(() => {
      setCur(target);
      setTimeout(() => setSwapping(false), 60);
    }, 180);
  }, [showcaseItems.length, safeIdx, stopAuto]);

  // Gentle auto-advance until visitor interacts
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    autoRef.current = setInterval(() => {
      if (!document.hidden) {
        setAnimDir(1);
        setCur((prev) => (prev + 1) % showcaseItems.length);
      }
    }, 5200);
    return stopAuto;
  }, [showcaseItems.length, stopAuto]);

  // Parallax + idle float loop
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const pxNodes = [...(stageRef.current?.querySelectorAll('.px') || [])].map((el) => ({
      el, d: Number(el.dataset.d || 6),
    }));
    let tx = 0, ty = 0, mx = 0, my = 0;
    const onMove = (e) => {
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onLeave = () => { tx = 0; ty = 0; };
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      window.addEventListener('pointermove', onMove);
      document.documentElement.addEventListener('mouseleave', onLeave);
    }
    let raf = 0;
    const t0 = performance.now();
    const loop = (now) => {
      mx += (tx - mx) * 0.07;
      my += (ty - my) * 0.07;
      const small = window.matchMedia('(max-width: 860px), (max-aspect-ratio: 1/1)').matches;
      const u = Math.min(window.innerWidth / 1440, window.innerHeight / 900);
      if (!small) {
        pxNodes.forEach(({ el, d }) => {
          el.style.translate = `${(-mx * d * u).toFixed(2)}px ${(-my * d * 0.6 * u).toFixed(2)}px`;
        });
      } else {
        pxNodes.forEach(({ el }) => { el.style.translate = ''; });
      }
      const bob = Math.sin(((now - t0) / 1000) * Math.PI * 2 / 4.2);
      if (shoeFloatRef.current) {
        shoeFloatRef.current.style.transform = `translate3d(${(mx * 8 * u).toFixed(2)}px, ${(bob * -7 * u).toFixed(2)}px, 0) rotateY(${(mx * 9).toFixed(2)}deg) rotateX(${(-my * 5).toFixed(2)}deg)`;
      }
      if (shadowRef.current) {
        shadowRef.current.style.scale = `${(1 + bob * 0.05).toFixed(3)} 1`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  // Mouse-wheel single-step gesture on desktop stage
  useEffect(() => {
    const onWheel = (e) => {
      if (window.matchMedia('(max-width: 860px), (max-aspect-ratio: 1/1)').matches) return;
      if (Math.abs(e.deltaY) < 8 && Math.abs(e.deltaX) < 8) return;
      const now = performance.now();
      if (now - lastStepRef.current < 850) return;
      lastStepRef.current = now;
      const dir = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) > 0 ? 1 : -1;
      goTo(safeIdx + dir, true);
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [safeIdx, goTo]);

  // Add to Bag with flying-shoe parabola animation into B button
  const handleAddToBag = useCallback(async () => {
    stopAuto();
    const srcEl = shoeWrapRef.current;
    const keyEl = bagKeyRef.current;
    if (srcEl && keyEl && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const src = srcEl.getBoundingClientRect();
      const key = keyEl.getBoundingClientRect();
      const fl = document.createElement('div');
      fl.className = 'flyer';
      fl.style.width = `${src.width}px`;
      fl.style.height = `${src.height}px`;
      const img = document.createElement('img');
      img.src = active.isCutout ? hfUrl(active.url, 800) : active.imageUrl;
      img.style.cssText = 'width:100%;height:100%;object-fit:contain;';
      fl.appendChild(img);
      document.body.appendChild(fl);

      const x0 = src.left, y0 = src.top;
      const x1 = key.left + key.width / 2 - src.width / 2;
      const y1 = key.top + key.height / 2 - src.height / 2;
      const cx = (x0 + x1) / 2 + (x1 - x0) * 0.1;
      const cy = Math.min(y0, y1) - 160;
      const kf = [];
      for (let k = 0; k <= 16; k++) {
        const t = k / 16, mt = 1 - t;
        const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
        const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
        kf.push({ transform: `translate(${x}px,${y}px) scale(${1 - 0.9 * t}) rotate(${-18 * t}deg)`, opacity: t > 0.92 ? 0 : 1 });
      }
      fl.animate(kf, { duration: 850, easing: 'cubic-bezier(.45,0,.35,1)', fill: 'forwards' }).onfinish = () => fl.remove();
      keyEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.28, .82)' }, { transform: 'scale(.92, 1.08)' }, { transform: 'scale(1)' }], { duration: 480, delay: 620 });
    }

    await addToBag({
      product_id: active.isLive ? active.id : null,
      variant_id: active.isLive ? active.defaultVariant?.id : null,
      title: active.fullTitle || active.modelName,
      size: active.defaultVariant?.size_uk ? `UK ${active.defaultVariant.size_uk}` : (active.defaultVariant?.size || 'UK 8'),
      color: active.colorName,
      price: active.price,
      image_url: active.isCutout ? active.url : active.imageUrl,
      isShowcaseDemo: !active.isLive,
    });
    toast.success(`${active.modelName} added to bag`);
  }, [active, addToBag, stopAuto]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'ArrowRight') goTo(safeIdx + 1, true);
      else if (e.key === 'ArrowLeft') goTo(safeIdx - 1, true);
      else if (e.key.toLowerCase() === 'b') handleAddToBag();
      else if (e.key.toLowerCase() === 'x') openSizeGuide(active.isLive ? active.id : null);
      else if (e.key.toLowerCase() === 'y') toggleWishlist(active);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [safeIdx, goTo, handleAddToBag, openSizeGuide, toggleWishlist, active]);

  // Mobile swipe
  const touchX = useRef(null);
  const onPointerDown = (e) => { if (e.pointerType !== 'mouse') touchX.current = e.clientX; };
  const onPointerUp = (e) => {
    if (touchX.current === null) return;
    const dx = e.clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 42) goTo(safeIdx + (dx < 0 ? 1 : -1), true);
  };

  // Scale giant name length cleanly
  const words = active.modelName.split(' ');
  const nameLen = active.modelName.length;
  const gk = Math.min(1, 10 / Math.max(8, nameLen));

  return (
    <main className="stage" ref={stageRef} onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
      {/* Top-Left Brand + Member Points */}
      <div className="acct tl px" data-d="8">
        <HexagonBadge>
          <span className="av">
            {active.isCutout
              ? <CutoutImage shoe={active} width={420} contain />
              : <img src={active.imageUrl} alt="" style={{ width: '100%', height: 34, objectFit: 'contain' }} />}
          </span>
        </HexagonBadge>
        <div>
          <div className="lbl">{BRAND_SHORT}</div>
          <div className="num">{user ? 'Member' : '2,230 pts'}</div>
        </div>
        <span className="gold-chip">{liveProducts.length > 0 && active.isLive ? 'LIVE' : 'GOLD'}</span>
      </div>

      {/* Top-Right Product Spec Stack */}
      <div className="prod tr px" data-d="8">
        <div className="cat-lbl">{active.category}</div>
        <div className="plist">
          <div className="spec-row head">
            <HexagonBadge><b>{String(safeIdx + 1).padStart(2, '0')}</b></HexagonBadge>
            <div>
              <div className="t">{active.modelName}</div>
              <div className="s">{active.category} · {active.colorName}</div>
            </div>
          </div>
          <div className="spec-row f">
            <HexagonBadge><Cloud className="ico" /></HexagonBadge>
            <div><div className="t">{active.cushion}</div><div className="s">CUSHION</div></div>
          </div>
          <div className="spec-row f">
            <HexagonBadge><Grip className="ico" /></HexagonBadge>
            <div><div className="t">{active.upper}</div><div className="s">UPPER</div></div>
          </div>
          <div className="spec-row f">
            <HexagonBadge><Leaf className="ico" /></HexagonBadge>
            <div><div className="t">{active.eco}</div><div className="s">DETAIL</div></div>
          </div>
        </div>
      </div>

      {/* Hero Center: Giant Masked Name + Contact Shadow + Floating 3D Shoe */}
      <div className="hero">
        <div className="giant c px" data-d="14" style={{ '--gk': gk }} aria-label={active.modelName}>
          {words.map((word, wi) => (
            <span key={`${active.id}-w-${wi}`} style={{ display: 'inline-flex', alignItems: 'center' }}>
              {wi > 0 && <span className="sp" />}
              <span className="w">
                {[...word].map((ch, ci) => (
                  <span
                    key={`${safeIdx}-${wi}-${ci}`}
                    className="ch"
                    style={{
                      transform: swapping ? 'translateY(105%)' : 'translateY(0)',
                      transition: `transform 0.55s cubic-bezier(.16,1,.3,1) ${(wi * 4 + ci) * 28}ms`,
                    }}
                  >
                    {ch}
                  </span>
                ))}
              </span>
            </span>
          ))}
        </div>

        <div className="shadow c" ref={shadowRef} />

        <div
          className="shoeWrap c"
          ref={shoeWrapRef}
          onClick={() => active.isLive ? setQuickViewProduct(active.raw) : openSizeGuide(null)}
          title={active.isLive ? 'Click for full details & size selection' : 'Click to open footwear size guide'}
        >
          <div className="shoeFloat" ref={shoeFloatRef}>
            <div
              className="shoeLayer"
              style={{
                opacity: swapping ? 0 : 1,
                transform: swapping ? `translateX(${-animDir * 24}%) rotate(${-animDir * 6}deg)` : 'translateX(0) rotate(0deg)',
                transition: 'opacity 0.35s ease, transform 0.6s cubic-bezier(.22,1,.36,1)',
              }}
            >
              {active.isCutout ? (
                <CutoutImage shoe={active} width={2048} />
              ) : (
                <img src={active.imageUrl} alt={active.modelName} className="standard-shoe" />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Pill Rail Colourway Selector */}
      <div className="sel c px" data-d="5" role="group" aria-label="Footwear Colourways">
        <button className="arrow" onClick={() => goTo(safeIdx - 1, true)} aria-label="Previous shoe">
          <ChevronLeft size={18} strokeWidth={3} />
        </button>

        <div className="rail" ref={railRef}>
          <div className="track" ref={trackRef}>
            <div className="pill" ref={pillRef}>
              <span className="glyph"><i /></span>
              <span className="lab">Select</span>
            </div>
            {showcaseItems.map((item, idx) => (
              <button
                key={item.id || idx}
                ref={(el) => { thumbRefs.current[idx] = el; }}
                type="button"
                className={`th ${idx === safeIdx ? 'on' : ''}`}
                aria-label={`${item.modelName} ${item.colorName}`}
                onClick={() => goTo(idx, true)}
              >
                <span className="disc">
                  <span className="mini">
                    {item.isCutout
                      ? <CutoutImage shoe={item} width={420} contain />
                      : <img src={item.imageUrl} alt="" style={{ width: '92%', height: '92%', objectFit: 'contain' }} />}
                  </span>
                </span>
                {item.isNew && <span className="dot" />}
              </button>
            ))}
          </div>
        </div>

        <button className="arrow" onClick={() => goTo(safeIdx + 1, true)} aria-label="Next shoe">
          <ChevronRight size={18} strokeWidth={3} />
        </button>
      </div>

      {/* Description */}
      <p className="desc bl px" data-d="6">
        {active.desc}
        {liveProducts.length > 0 && (
          <button
            type="button"
            onClick={() => setSourceMode((m) => (m === 'showcase' ? 'live' : 'showcase'))}
            style={{ display: 'block', marginTop: 6, fontSize: 11, fontWeight: 700, textDecoration: 'underline', opacity: 0.78 }}
          >
            {sourceMode === 'showcase' ? `Switch to Live Inventory (${liveProducts.length})` : 'Preview Studio Editions'}
          </button>
        )}
      </p>

      {/* Free Shipping Bar */}
      <div className="ship bc px" data-d="6">
        <HexagonBadge className="cube" fill="#fff" stroke="#fff">
          <span style={{ fontSize: 11, fontWeight: 900, color: 'var(--esp)' }}>₹</span>
        </HexagonBadge>
        <div className="bar">
          <div className="fill" style={{ width: `${Math.max(18, freeShipPct)}%` }} />
          <span className="amt">{formatINR(bagSubtotal)} / {formatINR(FREE_SHIPPING_THRESHOLD)}</span>
        </div>
        <span className="free">
          <Truck size={18} />
          <span>{freeShipUnlocked ? 'you ship free' : 'free shipping'}</span>
        </span>
      </div>

      {/* Action Shortcuts */}
      <div className="acts">
        <button type="button" className="act a-size bl px" data-d="6" onClick={() => openSizeGuide(active.isLive ? active.id : null)}>
          <span className="key">X</span>Size guide
        </button>
        <button type="button" className="act a-wish bc px" data-d="6" onClick={() => toggleWishlist(active)}>
          <span className="key" style={isWishlisted(active.id) ? { background: 'var(--burnt)', color: '#fff' } : undefined}>Y</span>
          {isWishlisted(active.id) ? 'Saved' : 'Wishlist'}
        </button>
        <button type="button" className="act a-bag br px" data-d="6" onClick={handleAddToBag}>
          <span className="key" ref={bagKeyRef}>
            B
            {bagCount > 0 && <span className="bag-badge">{bagCount}</span>}
          </span>
          Add to bag&nbsp;&nbsp;{formatINR(active.price)}
        </button>
      </div>

      <div className="partner-tag">
        DWARKESH CLOTHING &amp; SHOES · Operation Partner: {OPERATION_PARTNER}
      </div>
    </main>
  );
}
