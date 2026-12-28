import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { TOKEN_KEY } from '../utils/api';

const AuthContext = createContext(null);
const ADMIN_ROLES = ['super_admin', 'admin', 'business_owner', 'store_admin', 'store_manager', 'inventory_manager', 'manager'];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('dwk_shoes_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY) || localStorage.getItem('noren_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      const u = res.data?.user || res.data;
      if (u?.id) {
        setUser(u);
        localStorage.setItem('dwk_shoes_user', JSON.stringify(u));
      }
    } catch {
      setUser(null);
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem('dwk_shoes_user');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token, user: u } = res.data || {};
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem('dwk_shoes_user', JSON.stringify(u));
    }
    setUser(u);
    return u;
  };

  const register = async ({ name, email, phone, password }) => {
    const res = await api.post('/auth/register', { name, email, phone, password });
    const { token, user: u } = res.data || {};
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem('dwk_shoes_user', JSON.stringify(u));
    }
    setUser(u);
    return u;
  };

  const logout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('dwk_shoes_user');
    setUser(null);
  };

  const isAdmin = Boolean(user && ADMIN_ROLES.includes(String(user.role || '').toLowerCase()));

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin, login, register, logout, refreshMe, authModalOpen, setAuthModalOpen }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
