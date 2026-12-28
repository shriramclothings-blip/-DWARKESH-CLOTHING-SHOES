import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { FREE_SHIPPING_THRESHOLD } from '../config/themes';
import { useAuth } from './AuthContext';

const StoreContext = createContext(null);
const GUEST_BAG_KEY = 'dwk_shoes_guest_bag';
const WISHLIST_KEY = 'dwk_shoes_wishlist';

export function StoreProvider({ children }) {
  const { user } = useAuth();
  const [bagItems, setBagItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(GUEST_BAG_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [bagOpen, setBagOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [sizeGuideProductId, setSizeGuideProductId] = useState(null);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const loadServerCart = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get('/cart');
      const rows = Array.isArray(res.data) ? res.data : (res.data?.items || []);
      setBagItems(rows.map((r) => ({
        key: `srv-${r.id}`,
        serverId: r.id,
        product_id: r.product_id,
        variant_id: r.variant_id,
        title: r.title,
        size: r.size,
        color: r.selected_colour || r.color || '',
        price: Number(r.variant_selling_price || (r.discount_percent > 0 ? Math.round(r.price * (1 - r.discount_percent / 100)) : r.price)),
        quantity: Number(r.quantity || 1),
        image_url: r.image_url,
        isLive: true,
      })));
    } catch {}
  }, [user]);

  useEffect(() => {
    if (user) {
      loadServerCart();
    }
  }, [user, loadServerCart]);

  useEffect(() => {
    if (!user) {
      localStorage.setItem(GUEST_BAG_KEY, JSON.stringify(bagItems.filter((x) => !x.isLive)));
    }
  }, [bagItems, user]);

  useEffect(() => {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
  }, [wishlist]);

  const addToBag = async ({ product_id, variant_id, title, size = 'UK 8', color = '', price = 0, image_url = '', quantity = 1, isShowcaseDemo = false }) => {
    // Sync to real backend cart when signed in and product has live DB IDs
    if (user && product_id && variant_id && !isShowcaseDemo) {
      try {
        await api.post('/cart', { product_id, variant_id, quantity, selected_colour: color || undefined });
        await loadServerCart();
        return true;
      } catch (err) {
        toast.error(err.response?.data?.message || 'Could not add to bag');
        return false;
      }
    }

    // Local bag fallback for guests or studio showcase preview items
    const itemKey = `${product_id || title}::${variant_id || size}::${color}`;
    setBagItems((prev) => {
      const idx = prev.findIndex((x) => x.key === itemKey);
      if (idx >= 0) {
        return prev.map((x, i) => (i === idx ? { ...x, quantity: x.quantity + quantity } : x));
      }
      return [...prev, { key: itemKey, product_id, variant_id, title, size, color, price: Number(price || 0), quantity, image_url, isLive: false, isShowcaseDemo }];
    });
    return true;
  };

  const updateBagQty = async (item, nextQty) => {
    if (nextQty <= 0) return removeFromBag(item);
    if (user && item.serverId) {
      try {
        await api.put(`/cart/${item.serverId}`, { quantity: nextQty });
        await loadServerCart();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Update failed');
      }
      return;
    }
    setBagItems((prev) => prev.map((x) => (x.key === item.key ? { ...x, quantity: nextQty } : x)));
  };

  const removeFromBag = async (item) => {
    if (user && item.serverId) {
      try {
        await api.delete(`/cart/${item.serverId}`);
        await loadServerCart();
      } catch {}
      return;
    }
    setBagItems((prev) => prev.filter((x) => x.key !== item.key));
  };

  const clearBag = async () => {
    if (user) {
      try { await api.delete('/cart/clear'); } catch {}
    }
    setBagItems([]);
    localStorage.removeItem(GUEST_BAG_KEY);
  };

  const toggleWishlist = (item) => {
    const id = String(item.id || item.key || item.title);
    setWishlist((prev) => {
      const exists = prev.some((x) => x.id === id);
      if (exists) {
        toast('Removed from wishlist');
        return prev.filter((x) => x.id !== id);
      }
      toast.success(`Saved ${item.title || item.modelName} to wishlist`);
      return [...prev, { id, title: item.title || item.modelName, color: item.colorName || item.primary_colour || '', price: item.effective_price || item.price || 0, image: item.primary_image || item.url || '' }];
    });
  };

  const isWishlisted = (id) => wishlist.some((x) => x.id === String(id));

  const bagCount = bagItems.reduce((s, i) => s + Number(i.quantity || 1), 0);
  const bagSubtotal = bagItems.reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 1), 0);
  const freeShipPct = Math.min(100, (bagSubtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const freeShipUnlocked = bagSubtotal >= FREE_SHIPPING_THRESHOLD;

  const openSizeGuide = (productId = null) => {
    setSizeGuideProductId(productId);
    setSizeGuideOpen(true);
  };

  return (
    <StoreContext.Provider value={{
      bagItems, bagCount, bagSubtotal, freeShipPct, freeShipUnlocked,
      bagOpen, setBagOpen, addToBag, updateBagQty, removeFromBag, clearBag, loadServerCart,
      wishlist, toggleWishlist, isWishlisted,
      sizeGuideOpen, setSizeGuideOpen, sizeGuideProductId, openSizeGuide,
      quickViewProduct, setQuickViewProduct,
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);
