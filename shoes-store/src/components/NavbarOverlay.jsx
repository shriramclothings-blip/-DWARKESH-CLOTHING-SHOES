import { Link, useLocation } from 'react-router-dom';
import { Sparkles, LayoutGrid, SlidersHorizontal, ShoppingBag, User, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { MAIN_SITE_URL } from '../utils/api';

export default function NavbarOverlay() {
  const { pathname } = useLocation();
  const { user, isAdmin, setAuthModalOpen } = useAuth();
  const { bagCount, setBagOpen } = useStore();

  return (
    <nav className="studio-nav" aria-label="DWARKESH Footwear Studio Navigation">
      <Link to="/" className="nav-brand">
        <svg width="20" height="22" viewBox="0 0 100 112" aria-hidden="true">
          <path d="M50 5 L93 30 L93 82 L50 107 L7 82 L7 30 Z" fill="#0F2A47" stroke="#B89347" strokeWidth="8" strokeLinejoin="round" />
          <text x="50" y="68" textAnchor="middle" fontWeight="900" fontSize="42" fill="#F5F1E8">D</text>
        </svg>
        <span>DWARKESH SHOES</span>
      </Link>

      <Link to="/" className={pathname === '/' ? 'active' : ''}>
        <Sparkles size={13} /> Stage
      </Link>
      <Link to="/catalog" className={pathname === '/catalog' ? 'active' : ''}>
        <LayoutGrid size={13} /> Catalog
      </Link>
      <Link to="/admin" className={pathname === '/admin' ? 'active' : ''}>
        <SlidersHorizontal size={13} /> {isAdmin ? 'Studio Admin' : 'Upload / Admin'}
      </Link>
      <button type="button" onClick={() => setBagOpen(true)}>
        <ShoppingBag size={13} /> Bag {bagCount > 0 ? `(${bagCount})` : ''}
      </button>
      <button type="button" onClick={() => setAuthModalOpen(true)}>
        <User size={13} /> {user ? (user.name?.split(' ')[0] || 'Account') : 'Sign In'}
      </button>
      <a href={MAIN_SITE_URL} target="_blank" rel="noopener noreferrer" title="Open full DWARKESH CLOTHING & SHOES store">
        <ExternalLink size={12} /> Main Store
      </a>
    </nav>
  );
}
