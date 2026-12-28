import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSiteSettings } from '../context/SiteSettingsContext';
import {
  ShoppingBag, Search, Menu, X, User, LogOut,
  Package, LayoutDashboard, ChevronDown, Heart, Bell
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import api from '../utils/api';

/* ─── Notification dropdown ────────────────────────────── */
function NotifDropdown({ onClose }) {
  const { setNotifCount } = useAuth();
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(true);
  const ref = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/users/notifications');
      setNotifs(res.data);
      await api.put('/users/notifications/read');
      setNotifCount(0);
    } catch {} finally { setLoading(false); }
  }, [setNotifCount]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, [onClose]);

  return (
    <div ref={ref} className="fade-in" style={{
      position: 'absolute', right: 0, top: 'calc(100% + 8px)',
      width: 'min(320px, calc(100vw - 16px))', maxHeight: '80vh',
      background: '#faf9f6', border: '1px solid #e6e0d8', borderRadius: 8,
      boxShadow: '0 16px 48px rgba(26,26,24,0.14)',
      zIndex: 500, display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      <div style={{ padding: '12px 16px', borderBottom: '1px solid #e6e0d8', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#1a1a18' }}>Notifications</span>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8c877e', display: 'flex', padding: 4 }}><X size={14} /></button>
      </div>
      <div style={{ overflowY: 'auto', flex: 1 }}>
        {loading ? Array.from({ length: 3 }).map((_, i) => (
          <div key={i} style={{ padding: '12px 16px', borderBottom: '1px solid #f2ede6' }}>
            <div className="skeleton" style={{ height: 12, borderRadius: 2, marginBottom: 6 }} />
            <div className="skeleton" style={{ height: 10, borderRadius: 2, width: '55%' }} />
          </div>
        )) : notifs.length === 0 ? (
          <div style={{ padding: '32px 16px', textAlign: 'center' }}>
            <Bell size={22} style={{ margin: '0 auto 8px', color: '#e6e0d8' }} />
            <p style={{ fontSize: 12, color: '#8c877e' }}>No notifications yet</p>
          </div>
        ) : notifs.map(n => (
          <div key={n.id} onClick={onClose} style={{ padding: '12px 16px', borderBottom: '1px solid #f2ede6', cursor: 'pointer', background: n.is_read ? 'transparent' : '#f5f0e8' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: n.is_read ? 'transparent' : '#8c6d46', flexShrink: 0, marginTop: 5 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, color: '#2c2c29', lineHeight: 1.5, marginBottom: 2 }}>{n.message}</p>
                <p style={{ fontSize: 11, color: '#8c877e' }}>{new Date(n.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ padding: '10px 16px', borderTop: '1px solid #e6e0d8', flexShrink: 0 }}>
        <Link to="/profile?tab=Notifications" onClick={onClose} style={{ fontSize: 11, color: '#8c6d46', fontWeight: 600, letterSpacing: '0.06em', textDecoration: 'none' }}>
          View all →
        </Link>
      </div>
    </div>
  );
}

/* ─── Main Navbar (Reference UI layout) ────────────────── */
export default function Navbar() {
  const { user, logout, cartCount, wishlistCount, notifCount } = useAuth();
  const { settings, activeSegments, menEnabled, womenEnabled } = useSiteSettings();
  const customSegments = (activeSegments || []).filter(s => !s.is_core && s.show_in_nav !== false);
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  const [scrolled,   setScrolled]   = useState(false);
  const [menuOpen,   setMenuOpen]   = useState(false);
  const [dropOpen,   setDropOpen]   = useState(false);
  const [notifOpen,  setNotifOpen]  = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ,    setSearchQ]    = useState('');
  const [menOpen,    setMenOpen]    = useState(false);
  const [womenOpen,  setWomenOpen]  = useState(false);
  const [fwOpen,     setFwOpen]     = useState(false);
  const [mobFwOpen,  setMobFwOpen]  = useState(false);

  const dropRef  = useRef(null);
  const notifRef = useRef(null);
  const menRef   = useRef(null);
  const womenRef = useRef(null);
  const fwRef    = useRef(null);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 10);
    fn();
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  useEffect(() => {
    const fn = (e) => {
      if (dropRef.current  && !dropRef.current.contains(e.target))  setDropOpen(false);
      if (menRef.current   && !menRef.current.contains(e.target))    setMenOpen(false);
      if (womenRef.current && !womenRef.current.contains(e.target))  setWomenOpen(false);
      if (fwRef.current    && !fwRef.current.contains(e.target))     setFwOpen(false);
    };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, []);

  useEffect(() => {
    setMenuOpen(false); setDropOpen(false); setNotifOpen(false);
    setSearchOpen(false); setMenOpen(false); setWomenOpen(false); setFwOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQ.trim()) return;
    navigate(`/shop?search=${encodeURIComponent(searchQ.trim())}`);
    setSearchOpen(false);
  };

  const MEN_TOPWEAR = [
    { label: 'All Men',              slug: null },
    { label: 'T-Shirts',             slug: 't-shirts' },
    { label: 'Oversized T-Shirts',   slug: 'oversized-t-shirts' },
    { label: 'Polo',                 slug: 'polo' },
    { label: 'Full Sleeve Tees',     slug: 'full-sleeve-tees' },
    { label: 'Henley & Graphic Tees',slug: 'henley-tees' },
    { label: 'Shirts',               slug: 'shirts' },
    { label: 'Casual Shirts',        slug: 'casual-shirts' },
    { label: 'Formal Shirts',        slug: 'formal-shirts' },
    { label: 'Linen Shirts',         slug: 'linen-shirts' },
    { label: 'Printed Shirts',       slug: 'printed-shirts' },
  ];
  const MEN_BOTTOMS_OUTER = [
    { label: 'Jeans',                slug: 'jeans' },
    { label: 'Chinos',               slug: 'chinos' },
    { label: 'Cargo Pants',          slug: 'cargo' },
    { label: 'Trousers',             slug: 'trousers' },
    { label: 'Formal Trousers',      slug: 'formal-trousers' },
    { label: 'Joggers',              slug: 'joggers' },
    { label: 'Track Pants',          slug: 'track-pants' },
    { label: 'Shorts',               slug: 'shorts' },
    { label: 'Jackets',              slug: 'jackets' },
    { label: 'Denim & Bomber',       slug: 'bomber-jackets' },
    { label: 'Hoodies',              slug: 'hoodies' },
    { label: 'Sweatshirts',          slug: 'sweatshirts' },
    { label: 'Sweaters & Cardigans', slug: 'sweaters' },
  ];
  const MEN_ETHNIC_FORMAL_ACC = [
    { label: 'Kurta Sets',           slug: 'men-kurta-sets' },
    { label: 'Ethnic Wear',          slug: 'men-ethnic-wear' },
    { label: 'Nehru Jackets',        slug: 'nehru-jackets' },
    { label: 'Sherwani & Indo-West', slug: 'sherwani' },
    { label: 'Pathani Suits',        slug: 'pathani-suits' },
    { label: 'Blazers',              slug: 'blazers' },
    { label: 'Suits & Tuxedos',      slug: 'suits-tuxedos' },
    { label: 'Activewear',           slug: 'activewear' },
    { label: 'Innerwear',            slug: 'innerwear' },
    { label: 'Men Footwear',         slug: 'men-footwear' },
    { label: 'Watches & Belts',      slug: 'men-belts-watches' },
    { label: 'Accessories',          slug: 'accessories' },
  ];
  const WOMEN_ETHNIC = [
    { label: 'Kurtis', slug: 'kurtis' }, { label: 'Kurtas', slug: 'kurtas' },
    { label: 'Kurta Sets', slug: 'kurta-sets' }, { label: 'Anarkali Suits', slug: 'anarkali-suits' },
    { label: 'Salwar Suits', slug: 'salwar-suits' }, { label: 'Co-Ord Sets', slug: 'co-ord-sets' },
    { label: 'Cotton Kurtis', slug: 'cotton-kurtis' }, { label: 'Printed Kurtis', slug: 'printed-kurtis' },
    { label: 'Chikankari', slug: 'chikankari' }, { label: 'Straight Kurtis', slug: 'straight-kurtis' },
  ];
  const WOMEN_WESTERN = [
    { label: 'Tops', slug: 'tops' }, { label: 'Dresses', slug: 'dresses' },
    { label: 'Skirts', slug: 'skirts' }, { label: 'Jeans', slug: 'women-jeans' },
    { label: 'Trousers', slug: 'trousers' }, { label: 'Blazers', slug: 'blazers' },
    { label: 'Jackets', slug: 'women-jackets' }, { label: 'Leggings', slug: 'leggings' },
  ];
  const WOMEN_ACC = [
    { label: 'Dupattas', slug: 'dupattas' }, { label: 'Handbags', slug: 'handbags' },
    { label: 'Palazzo', slug: 'palazzo' }, { label: 'Scarves', slug: 'scarves' },
  ];

  const iconBtn = {
    width: 38, height: 42, flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'none', border: 'none', cursor: 'pointer',
    color: '#1a1a18', position: 'relative', textDecoration: 'none',
  };
  const badge = {
    position: 'absolute', top: 4, right: 2,
    minWidth: 16, height: 16, background: '#1a1a18', color: '#faf9f6',
    fontSize: 9, fontWeight: 700, borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 3px',
  };

  const navLinkStyle = (active) => ({
    fontSize: 13.5,
    fontWeight: active ? 600 : 500,
    color: active ? '#1a1a18' : '#3d3d39',
    textDecoration: 'none',
    whiteSpace: 'nowrap',
    padding: '6px 0',
    borderBottom: active ? '2px solid #1a1a18' : '2px solid transparent',
    transition: 'color 0.2s, border-color 0.2s',
  });

  const FW_MEN = [
    { label: 'Casual Shoes', slug: 'men-casual-shoes' },
    { label: 'Formal Shoes', slug: 'men-formal-shoes' },
    { label: 'Sneakers', slug: 'men-sneakers' },
    { label: 'Sports & Running', slug: 'men-running-shoes' },
    { label: 'Loafers & Slip-Ons', slug: 'men-loafers' },
    { label: 'Derby / Oxford / Brogues', slug: 'men-oxford-shoes' },
    { label: 'Boots & Chelsea', slug: 'men-chelsea-boots' },
    { label: 'Sandals & Slippers', slug: 'men-sandals' },
    { label: 'Mojaris, Juttis & Wedding', slug: 'men-mojaris' },
  ];
  const FW_WOMEN = [
    { label: 'Heels & High Heels', slug: 'women-heels' },
    { label: 'Block & Kitten Heels', slug: 'women-block-heels' },
    { label: 'Wedges', slug: 'women-wedges' },
    { label: 'Flats & Ballerinas', slug: 'women-ballerinas' },
    { label: 'Sneakers & Casual', slug: 'women-sneakers' },
    { label: 'Sports & Running', slug: 'women-running-shoes' },
    { label: 'Sandals & Slides', slug: 'women-sandals' },
    { label: 'Boots & Ankle Boots', slug: 'women-ankle-boots' },
    { label: 'Juttis, Mojaris & Bridal', slug: 'women-juttis' },
  ];
  const FW_UNISEX = [
    { label: 'Unisex Sneakers', slug: 'unisex-sneakers' },
    { label: 'Unisex Casual', slug: 'unisex-casual-shoes' },
    { label: 'Unisex Sports & Running', slug: 'unisex-sports-shoes' },
    { label: 'Slides & Slippers', slug: 'unisex-slides' },
    { label: 'Sandals & Flip-Flops', slug: 'unisex-sandals' },
    { label: 'Comfort Clogs', slug: 'unisex-clogs' },
    { label: 'Outdoor Footwear', slug: 'outdoor-footwear' },
  ];
  const FW_SPEC = [
    { label: 'School Shoes', slug: 'school-shoes' },
    { label: 'Work & Safety Shoes', slug: 'safety-shoes' },
    { label: 'Hiking & Trekking', slug: 'trekking-shoes' },
    { label: 'Gym Shoes', slug: 'gym-shoes' },
    { label: 'Cricket / Football / Court', slug: 'cricket-shoes' },
    { label: 'Cycling Shoes', slug: 'cycling-shoes' },
    { label: 'Rain & Winter Boots', slug: 'winter-boots' },
  ];

  const isHomeActive = pathname === '/';
  const isMenActive = pathname === '/shop' && search.includes('gender=men');
  const isWomenActive = pathname === '/shop' && search.includes('gender=women') && !search.includes('category=kurtis');
  const isKurtiActive = pathname === '/shop' && search.includes('category=kurtis');
  const isOffersActive = pathname === '/shop' && (search.includes('sort=popular') || search.includes('featured=true'));
  const isAboutActive = pathname === '/contact';

  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 200 }}>

      {/* ── Top Announcement Bar (exact reference layout) ── */}
      <div style={{ background: '#1a1a18', color: '#e8e4dc', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="wrap" style={{ height: 34, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 11.5 }}>
          <div
            style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', letterSpacing: '0.02em', color: '#e8e4dc' }}
            dangerouslySetInnerHTML={{
              __html: settings.announcement_text || 'Free Shipping on Orders Above ₹999 &nbsp;|&nbsp; No Return / No Exchanges'
            }}
          />
          <div className="hide-mobile" style={{ alignItems: 'center', gap: 12, flexShrink: 0, fontSize: 11.5, color: '#d4cfc7' }}>
            <Link to="/orders" style={{ color: 'inherit', textDecoration: 'none' }}>Track Order</Link>
            <span style={{ opacity: 0.4 }}>|</span>
            <Link to="/track-query" style={{ color: 'inherit', textDecoration: 'none' }}>Support</Link>
            <span style={{ opacity: 0.4 }}>|</span>
            <Link to="/contact" style={{ color: 'inherit', textDecoration: 'none' }}>About Us</Link>
          </div>
        </div>
      </div>

      {/* ── Main Navigation Bar ── */}
      <nav style={{
        background: 'rgba(250, 249, 246, 0.98)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid #e6e0d8',
        boxShadow: scrolled ? '0 4px 20px rgba(26,26,24,0.06)' : 'none',
        transition: 'box-shadow 0.25s ease',
      }}>
        <div className="wrap" style={{ height: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>

          {/* Left: Mobile hamburger + Brand Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <button onClick={() => setMenuOpen(m => !m)}
              className="hide-desktop"
              style={{ width: 38, height: 42, flexShrink: 0, alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: '#1a1a18' }}
              aria-label="Menu">
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>

            <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }} aria-label="Dwarkesh Clothing & Shoes Home">
              <BrandLogo variant="dark" size="md" />
            </Link>
          </div>

          {/* Center: Desktop Navigation Links */}
          <div className="hide-mobile" style={{ alignItems: 'center', gap: 26, justifyContent: 'center' }}>
            <Link to="/" style={navLinkStyle(isHomeActive)}>Home</Link>

            {/* Men 3-column mega dropdown */}
            {menEnabled && (
            <div ref={menRef} style={{ position: 'relative' }}
              onMouseEnter={() => { setMenOpen(true); setWomenOpen(false); }}
              onMouseLeave={() => setMenOpen(false)}>
              <Link to="/shop?gender=men" onClick={() => setMenOpen(false)}
                style={{ ...navLinkStyle(isMenActive), display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                Men <ChevronDown size={12} style={{ opacity: 0.65, transform: menOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
              </Link>
              {menOpen && (
                <div className="fade-in" style={{ position: 'absolute', top: 'calc(100% + 10px)', left: '-80px', background: '#faf9f6', border: '1px solid #e6e0d8', borderRadius: 8, boxShadow: '0 16px 48px rgba(26,26,24,0.12)', width: 640, maxWidth: 'calc(100vw - 32px)', zIndex: 400, padding: '20px 22px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0 20px' }}>
                  <div style={{ position: 'absolute', top: -12, left: 0, right: 0, height: 12 }} />
                  <div>
                    <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#8c6d46', marginBottom: 10 }}>Shirts &amp; T-Shirts</p>
                    {MEN_TOPWEAR.map(c => (
                      <Link key={c.label} to={c.slug ? `/shop?gender=men&category=${c.slug}` : '/shop?gender=men'} onClick={() => setMenOpen(false)}
                        style={{ display: 'block', padding: '5px 0', fontSize: 13, color: '#2c2c29', textDecoration: 'none' }}
                        onMouseEnter={e => e.currentTarget.style.color = '#8c6d46'}
                        onMouseLeave={e => e.currentTarget.style.color = '#2c2c29'}>{c.label}</Link>
                    ))}
                  </div>
                  <div>
                    <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#8c6d46', marginBottom: 10 }}>Bottoms &amp; Outerwear</p>
                    {MEN_BOTTOMS_OUTER.map(c => (
                      <Link key={c.slug} to={`/shop?gender=men&category=${c.slug}`} onClick={() => setMenOpen(false)}
                        style={{ display: 'block', padding: '5px 0', fontSize: 13, color: '#2c2c29', textDecoration: 'none' }}
                        onMouseEnter={e => e.currentTarget.style.color = '#8c6d46'}
                        onMouseLeave={e => e.currentTarget.style.color = '#2c2c29'}>{c.label}</Link>
                    ))}
                  </div>
                  <div>
                    <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#8c6d46', marginBottom: 10 }}>Ethnic, Formal &amp; Acc</p>
                    {MEN_ETHNIC_FORMAL_ACC.map(c => (
                      <Link key={c.slug} to={`/shop?gender=men&category=${c.slug}`} onClick={() => setMenOpen(false)}
                        style={{ display: 'block', padding: '5px 0', fontSize: 13, color: '#2c2c29', textDecoration: 'none' }}
                        onMouseEnter={e => e.currentTarget.style.color = '#8c6d46'}
                        onMouseLeave={e => e.currentTarget.style.color = '#2c2c29'}>{c.label}</Link>
                    ))}
                    <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #f2ede6' }}>
                      {[{ label: 'New Arrivals', to: '/shop?gender=men&featured=true' }, { label: 'Best Sellers', to: '/shop?gender=men&sort=popular' }].map(i => (
                        <Link key={i.label} to={i.to} onClick={() => setMenOpen(false)}
                          style={{ display: 'block', padding: '4px 0', fontSize: 13, color: '#8c6d46', textDecoration: 'none', fontWeight: 600 }}>{i.label}</Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            )}

            {/* Women mega dropdown */}
            {womenEnabled && (
            <div ref={womenRef} style={{ position: 'relative' }}
              onMouseEnter={() => { setWomenOpen(true); setMenOpen(false); }}
              onMouseLeave={() => setWomenOpen(false)}>
              <Link to="/shop?gender=women" onClick={() => setWomenOpen(false)}
                style={{ ...navLinkStyle(isWomenActive), display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                Women <ChevronDown size={12} style={{ opacity: 0.65, transform: womenOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
              </Link>
              {womenOpen && (
                <div className="fade-in" style={{ position: 'absolute', top: 'calc(100% + 10px)', left: '-120px', background: '#faf9f6', border: '1px solid #e6e0d8', borderRadius: 8, boxShadow: '0 16px 48px rgba(26,26,24,0.12)', width: 580, maxWidth: 'calc(100vw - 32px)', zIndex: 400, padding: '20px 22px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0 20px' }}>
                  <div style={{ position: 'absolute', top: -12, left: 0, right: 0, height: 12 }} />
                  <div>
                    <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#8c6d46', marginBottom: 10 }}>Ethnic Wear</p>
                    {WOMEN_ETHNIC.map(c => (
                      <Link key={c.slug} to={`/shop?gender=women&category=${c.slug}`} onClick={() => setWomenOpen(false)}
                        style={{ display: 'block', padding: '5px 0', fontSize: 13, color: '#2c2c29', textDecoration: 'none' }}
                        onMouseEnter={e => e.currentTarget.style.color = '#8c6d46'}
                        onMouseLeave={e => e.currentTarget.style.color = '#2c2c29'}>{c.label}</Link>
                    ))}
                  </div>
                  <div>
                    <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#8c6d46', marginBottom: 10 }}>Western Wear</p>
                    {WOMEN_WESTERN.map(c => (
                      <Link key={c.slug} to={`/shop?gender=women&category=${c.slug}`} onClick={() => setWomenOpen(false)}
                        style={{ display: 'block', padding: '5px 0', fontSize: 13, color: '#2c2c29', textDecoration: 'none' }}
                        onMouseEnter={e => e.currentTarget.style.color = '#8c6d46'}
                        onMouseLeave={e => e.currentTarget.style.color = '#2c2c29'}>{c.label}</Link>
                    ))}
                  </div>
                  <div>
                    <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#8c6d46', marginBottom: 10 }}>Accessories</p>
                    {WOMEN_ACC.map(c => (
                      <Link key={c.slug} to={`/shop?gender=women&category=${c.slug}`} onClick={() => setWomenOpen(false)}
                        style={{ display: 'block', padding: '5px 0', fontSize: 13, color: '#2c2c29', textDecoration: 'none' }}
                        onMouseEnter={e => e.currentTarget.style.color = '#8c6d46'}
                        onMouseLeave={e => e.currentTarget.style.color = '#2c2c29'}>{c.label}</Link>
                    ))}
                    <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #f2ede6' }}>
                      {[{ label: 'New Arrivals', to: '/shop?gender=women&featured=true' }, { label: 'Best Sellers', to: '/shop?gender=women&sort=popular' }].map(i => (
                        <Link key={i.label} to={i.to} onClick={() => setWomenOpen(false)}
                          style={{ display: 'block', padding: '5px 0', fontSize: 13, color: '#8c6d46', textDecoration: 'none', fontWeight: 600 }}>{i.label}</Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            )}

            {/* Custom segments (from admin category & segment settings) */}
            {customSegments.map(seg => (
              <Link
                key={seg.slug}
                to={`/shop?gender=${seg.slug}`}
                style={navLinkStyle(pathname === '/shop' && search.includes(`gender=${seg.slug}`))}
              >
                {seg.label}
              </Link>
            ))}

            <Link to="/shop" style={navLinkStyle(pathname === '/shop' && !search.includes('gender=') && !search.includes('featured=') && !search.includes('sort=popular'))}>Clothing</Link>

            {/* Highlighted Footwear / Shoes 4-column Mega-Menu */}
            <div ref={fwRef} style={{ position: 'relative' }}
              onMouseEnter={() => { setFwOpen(true); setMenOpen(false); setWomenOpen(false); }}
              onMouseLeave={() => setFwOpen(false)}>
              <Link
                to="/footwear"
                onClick={() => setFwOpen(false)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  padding: '6px 14px', borderRadius: 999,
                  background: pathname === '/footwear' || fwOpen ? '#0F2A47' : '#F5F1E8',
                  color: pathname === '/footwear' || fwOpen ? '#D4B46A' : '#0F2A47',
                  border: `1.5px solid ${pathname === '/footwear' || fwOpen ? '#B89347' : '#B89347'}`,
                  fontSize: 13, fontWeight: 700, textDecoration: 'none',
                  letterSpacing: '0.02em', whiteSpace: 'nowrap', transition: 'all 0.2s',
                }}
              >
                Shoes &amp; Footwear <ChevronDown size={12} style={{ opacity: 0.85, transform: fwOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
              </Link>
              {fwOpen && (
                <div className="fade-in" style={{ position: 'absolute', top: 'calc(100% + 12px)', left: '50%', transform: 'translateX(-50%)', background: '#FAF8F3', border: '1px solid #DDD4C2', borderTop: '3px solid #B89347', borderRadius: 12, boxShadow: '0 22px 60px rgba(15,42,71,0.18)', width: 'min(820px, calc(100vw - 32px))', zIndex: 420, padding: '20px 24px 16px' }}>
                  <div style={{ position: 'absolute', top: -14, left: 0, right: 0, height: 14 }} />
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0 20px' }}>
                    {[
                      { title: "Men's Shoes", items: FW_MEN, grp: 'men' },
                      { title: "Women's Shoes", items: FW_WOMEN, grp: 'women' },
                      { title: 'Unisex & Casual', items: FW_UNISEX, grp: 'unisex' },
                      { title: 'Sports & Specialized', items: FW_SPEC, grp: 'specialized' },
                    ].map(col => (
                      <div key={col.title}>
                        <Link to={`/footwear?group=${col.grp}`} onClick={() => setFwOpen(false)} style={{ display: 'block', fontSize: 10, fontWeight: 800, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#8E6E2F', marginBottom: 10, textDecoration: 'none' }}>
                          {col.title}
                        </Link>
                        {col.items.map(it => (
                          <Link key={it.slug} to={`/footwear?category=${it.slug}`} onClick={() => setFwOpen(false)}
                            style={{ display: 'block', padding: '4.5px 0', fontSize: 12.5, color: '#0F2A47', textDecoration: 'none', fontWeight: 500 }}
                            onMouseEnter={e => { e.currentTarget.style.color = '#8E6E2F'; }}
                            onMouseLeave={e => { e.currentTarget.style.color = '#0F2A47'; }}>
                            {it.label}
                          </Link>
                        ))}
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #DDD4C2', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <span style={{ fontSize: 11.5, color: '#5A6472' }}>IND · UK · US · EU International Sizing + Half Sizes &amp; Size Finder</span>
                    <Link to="/footwear" onClick={() => setFwOpen(false)} style={{ padding: '7px 14px', borderRadius: 6, background: '#0F2A47', color: '#D4B46A', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
                      Explore All 65+ Shoe Categories →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link to="/shop?featured=true" style={navLinkStyle(pathname === '/shop' && search.includes('featured=true'))}>New Arrivals</Link>
            <Link to="/shop?sort=trending" style={navLinkStyle(pathname === '/shop' && search.includes('sort=trending'))}>Collections</Link>
            <Link to="/shop?sort=popular" style={navLinkStyle(isOffersActive)}>Offers</Link>
          </div>

          {/* Right: Inline Search Input (Desktop) + User / Wishlist / Cart Icons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>

            {/* Desktop inline search box */}
            <form onSubmit={handleSearch} className="hide-mobile" style={{
              alignItems: 'center',
              background: '#f1efe9',
              border: '1px solid #e6e0d8',
              borderRadius: 8,
              padding: '0 12px',
              height: 38,
              width: 220,
              marginRight: 6,
            }}>
              <Search size={15} color="#8c877e" style={{ flexShrink: 0 }} />
              <input
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
                placeholder="Search for products..."
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  fontSize: 13,
                  color: '#1a1a18',
                  padding: '0 8px',
                  width: '100%',
                }}
              />
            </form>

            {/* Mobile search icon */}
            <button onClick={() => setSearchOpen(s => !s)} className="hide-desktop" style={iconBtn} aria-label="Search">
              <Search size={19} />
            </button>

            {user ? (
              <>
                <div ref={notifRef} style={{ position: 'relative' }} className="hide-mobile">
                  <button onClick={() => setNotifOpen(o => !o)} style={iconBtn} aria-label="Notifications">
                    <Bell size={19} />
                    {notifCount > 0 && <span style={badge}>{notifCount > 9 ? '9+' : notifCount}</span>}
                  </button>
                  {notifOpen && <NotifDropdown onClose={() => setNotifOpen(false)} />}
                </div>

                <Link to="/wishlist" style={iconBtn} aria-label="Wishlist">
                  <Heart size={19} />
                  {wishlistCount > 0 && <span style={badge}>{wishlistCount > 9 ? '9+' : wishlistCount}</span>}
                </Link>

                <Link to="/cart" style={iconBtn} aria-label="Cart">
                  <ShoppingBag size={19} />
                  <span style={badge}>{cartCount > 0 ? (cartCount > 9 ? '9+' : cartCount) : 0}</span>
                </Link>

                {/* User avatar / dropdown */}
                <div ref={dropRef} style={{ position: 'relative' }}>
                  <button onClick={() => setDropOpen(d => !d)} style={iconBtn} aria-label="Account">
                    {user.avatar_url
                      ? <img src={user.avatar_url} alt="" style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #c9a96e' }} />
                      : <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#1a1a18', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#c9a96e', fontSize: 12, fontWeight: 700 }}>
                          {user.name?.[0]?.toUpperCase()}
                        </div>}
                  </button>
                  {dropOpen && (
                    <div className="fade-in" style={{ position: 'absolute', right: 0, top: 'calc(100% + 8px)', width: 'min(220px, calc(100vw - 16px))', background: '#faf9f6', border: '1px solid #e6e0d8', borderRadius: 8, boxShadow: '0 12px 40px rgba(26,26,24,0.14)', overflow: 'hidden', zIndex: 500 }}>
                      <div style={{ padding: '12px 14px', background: '#f5f0e8', borderBottom: '1px solid #e6e0d8' }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#1a1a18', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</div>
                        <div style={{ fontSize: 10, color: '#8c877e', marginTop: 2, textTransform: 'capitalize' }}>{(user.role || '').replace(/_/g, ' ')}</div>
                      </div>
                      {[{ to: '/profile', Icon: User, label: 'My Profile' }, { to: '/orders', Icon: Package, label: 'My Orders' }, { to: '/wishlist', Icon: Heart, label: 'Wishlist' }].map(({ to, Icon, label }) => (
                        <Link key={to} to={to} onClick={() => setDropOpen(false)}
                          style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px', fontSize: 13, color: '#2c2c29', textDecoration: 'none', borderBottom: '1px solid #f2ede6' }}
                          onMouseEnter={e => e.currentTarget.style.background = '#f5f0e8'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <Icon size={14} color="#8c877e" />{label}</Link>
                      ))}
                      {['admin','super_admin','business_owner','store_admin','store_manager','cashier','warehouse_manager','accountant'].includes(user.role) && (
                        <Link to="/admin" onClick={() => setDropOpen(false)}
                          style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px', fontSize: 13, color: '#8c6d46', fontWeight: 600, textDecoration: 'none', borderBottom: '1px solid #f2ede6' }}
                          onMouseEnter={e => e.currentTarget.style.background = '#f5f0e8'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <LayoutDashboard size={14} color="#8c6d46" />Admin Panel</Link>
                      )}
                      {user.role === 'influencer' && (
                        <Link to="/influencer/dashboard" onClick={() => setDropOpen(false)}
                          style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px', fontSize: 13, color: '#8c6d46', fontWeight: 600, textDecoration: 'none', borderBottom: '1px solid #f2ede6' }}
                          onMouseEnter={e => e.currentTarget.style.background = '#f5f0e8'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <LayoutDashboard size={14} color="#8c6d46" />Influencer Panel</Link>
                      )}
                      <button onClick={() => { logout(); navigate('/'); setDropOpen(false); }}
                        style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '11px 14px', fontSize: 13, color: '#991b1b', background: 'none', border: 'none', cursor: 'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#fef2f2'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <LogOut size={14} color="#991b1b" />Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" style={iconBtn} aria-label="Sign In" title="Sign In">
                  <User size={19} />
                </Link>
                <Link to="/wishlist" style={iconBtn} aria-label="Wishlist" title="Wishlist">
                  <Heart size={19} />
                </Link>
                <Link to="/cart" style={iconBtn} aria-label="Cart" title="Shopping Bag">
                  <ShoppingBag size={19} />
                  <span style={badge}>0</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* ── Mobile collapsible search bar ── */}
      {searchOpen && (
        <div className="fade-in" style={{ background: '#faf9f6', borderBottom: '1px solid #e6e0d8', padding: '12px 16px' }}>
          <form onSubmit={handleSearch} style={{ maxWidth: 520, margin: '0 auto', display: 'flex', gap: 8 }}>
            <input autoFocus value={searchQ} onChange={e => setSearchQ(e.target.value)}
              placeholder="Search Dwarkesh Clothing & Shoes..."
              style={{ flex: 1, padding: '10px 14px', fontSize: 16, background: '#fff', border: '1px solid #e6e0d8', color: '#1a1a18', outline: 'none', borderRadius: 6 }} />
            <button type="submit" style={{ padding: '10px 18px', background: '#1a1a18', color: '#faf9f6', border: 'none', fontSize: 12, fontWeight: 600, borderRadius: 6, cursor: 'pointer' }}>Search</button>
          </form>
        </div>
      )}

      {/* ── Mobile full-screen drawer ── */}
      {menuOpen && (
        <div className="fade-in" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: '#faf9f6', zIndex: 300, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', height: 64, borderBottom: '1px solid #e6e0d8', flexShrink: 0 }}>
            <Link to="/" onClick={() => setMenuOpen(false)}>
              <BrandLogo variant="dark" size="sm" />
            </Link>
            <button onClick={() => setMenuOpen(false)} style={{ width: 40, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: '#1a1a18' }}>
              <X size={22} />
            </button>
          </div>

          <div style={{ padding: '16px 20px', flex: 1 }}>
            <form onSubmit={(e) => { handleSearch(e); setMenuOpen(false); }} style={{ display: 'flex', gap: 8, marginBottom: 22 }}>
              <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Search for products..."
                style={{ flex: 1, padding: '11px 14px', fontSize: 16, border: '1px solid #e6e0d8', background: '#fff', color: '#1a1a18', outline: 'none', borderRadius: 8 }} />
              <button type="submit" style={{ padding: '11px 16px', background: '#1a1a18', color: '#faf9f6', border: 'none', borderRadius: 8, cursor: 'pointer' }}><Search size={16} /></button>
            </form>

            <div style={{ marginBottom: 16 }}>
              {/* Highlighted Mobile Shoes & Footwear Accordion */}
              <div style={{ background: '#0F2A47', borderRadius: 10, padding: '12px 14px', marginBottom: 12, border: '1.5px solid #B89347' }}>
                <button
                  type="button"
                  onClick={() => setMobFwOpen(o => !o)}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'none', border: 'none', color: '#D4B46A', fontSize: 15, fontWeight: 700, padding: 0, cursor: 'pointer' }}
                >
                  <span>Shoes &amp; Footwear (All 65+ Types)</span>
                  <ChevronDown size={16} style={{ transform: mobFwOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
                </button>
                {mobFwOpen && (
                  <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {[
                      { title: "Men's Shoes", items: FW_MEN },
                      { title: "Women's Shoes", items: FW_WOMEN },
                      { title: 'Unisex & Casual', items: FW_UNISEX },
                      { title: 'Sports & Specialized', items: FW_SPEC },
                    ].map(grp => (
                      <div key={grp.title}>
                        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', color: '#D4B46A', textTransform: 'uppercase', marginBottom: 5 }}>{grp.title}</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {grp.items.map(it => (
                            <Link key={it.slug} to={`/footwear?category=${it.slug}`} onClick={() => setMenuOpen(false)}
                              style={{ fontSize: 11.5, color: '#F5F1E8', background: 'rgba(245,241,232,0.1)', border: '1px solid rgba(212,180,106,0.35)', padding: '5px 10px', borderRadius: 999, textDecoration: 'none' }}>
                              {it.label}
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                    <Link to="/footwear" onClick={() => setMenuOpen(false)} style={{ textAlign: 'center', background: '#B89347', color: '#0A1D33', fontWeight: 700, fontSize: 12.5, padding: '9px', borderRadius: 8, textDecoration: 'none', marginTop: 4 }}>
                      Open Full Footwear Store →
                    </Link>
                  </div>
                )}
              </div>

              {[
                { to: '/', label: 'Home' },
                ...(menEnabled   ? [{ to: '/shop?gender=men',   label: "Men's Collection" }] : []),
                ...(womenEnabled ? [
                  { to: '/shop?gender=women',                   label: "Women's Collection" },
                  { to: '/shop?gender=women&category=kurtis',   label: 'Kurti & Kurta' },
                ] : []),
                ...customSegments.map(seg => ({
                  to: `/shop?gender=${seg.slug}`,
                  label: seg.label,
                })),
                { to: '/shop',              label: 'All Clothing' },
                { to: '/shop?featured=true',label: 'New Arrivals' },
                { to: '/shop?sort=popular', label: 'Best Offers' },
                { to: '/orders',            label: 'Track Order' },
                { to: '/track-query',       label: 'Support' },
                { to: '/contact',           label: 'About Us' },
              ].map(({ to, label }) => (
                <Link key={label} to={to} onClick={() => setMenuOpen(false)}
                  style={{ display: 'block', padding: '12px 0', fontSize: 15, fontWeight: 500, color: '#1a1a18', textDecoration: 'none', borderBottom: '1px solid #f2ede6' }}>
                  {label}
                </Link>
              ))}
            </div>

            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '2px solid #e6e0d8' }}>
              {user ? (
                <>
                  <div style={{ padding: '10px 0', marginBottom: 4 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#1a1a18' }}>{user.name}</div>
                    <div style={{ fontSize: 12, color: '#8c877e', marginTop: 2 }}>{user.email}</div>
                  </div>
                  {[{ to: '/profile', label: 'My Profile' }, { to: '/orders', label: 'My Orders' }, { to: '/wishlist', label: 'Wishlist' }, { to: '/cart', label: `Cart${cartCount > 0 ? ` (${cartCount})` : ''}` }].map(({ to, label }) => (
                    <Link key={to} to={to} onClick={() => setMenuOpen(false)}
                      style={{ display: 'block', padding: '11px 0', fontSize: 14, color: '#1a1a18', textDecoration: 'none', borderBottom: '1px solid #f2ede6' }}>
                      {label}
                    </Link>
                  ))}
                  {['admin','super_admin','business_owner','store_admin','store_manager','cashier','warehouse_manager','accountant'].includes(user.role) && (
                    <Link to="/admin" onClick={() => setMenuOpen(false)}
                      style={{ display: 'block', padding: '11px 0', fontSize: 14, color: '#8c6d46', fontWeight: 700, textDecoration: 'none', borderBottom: '1px solid #f2ede6' }}>
                      Admin Panel
                    </Link>
                  )}
                  <button onClick={() => { logout(); navigate('/'); setMenuOpen(false); }}
                    style={{ display: 'block', width: '100%', textAlign: 'left', padding: '11px 0', fontSize: 14, color: '#991b1b', background: 'none', border: 'none', cursor: 'pointer', marginTop: 4 }}>
                    Sign Out
                  </button>
                </>
              ) : (
                <div style={{ display: 'flex', gap: 10 }}>
                  <Link to="/login" onClick={() => setMenuOpen(false)}
                    style={{ flex: 1, textAlign: 'center', padding: '13px', fontSize: 13, fontWeight: 600, color: '#1a1a18', textDecoration: 'none', border: '1.5px solid #1a1a18', borderRadius: 8 }}>
                    Sign In
                  </Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)}
                    style={{ flex: 1, textAlign: 'center', padding: '13px', fontSize: 13, fontWeight: 600, color: '#faf9f6', textDecoration: 'none', background: '#1a1a18', borderRadius: 8 }}>
                    Create Account
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
