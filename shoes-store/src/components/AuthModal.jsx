import { useState, useEffect } from 'react';
import { X, LogOut, Package, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../utils/format';

export default function AuthModal() {
  const { user, isAdmin, authModalOpen, setAuthModalOpen, login, register, logout } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [busy, setBusy] = useState(false);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });

  useEffect(() => {
    if (authModalOpen && user) {
      api.get('/orders/my').then((r) => setOrders(Array.isArray(r.data) ? r.data : (r.data?.orders || []))).catch(() => {});
    }
  }, [authModalOpen, user]);

  if (!authModalOpen) return null;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'login') {
        const u = await login(form.email, form.password);
        toast.success(`Welcome back, ${u?.name || 'Guest'}!`);
      } else {
        const u = await register(form);
        toast.success(`Account created! Welcome, ${u?.name}!`);
      }
      setAuthModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="overlay-backdrop center" onClick={() => setAuthModalOpen(false)}>
      <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ background: '#0F2A47', color: '#F5F1E8', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.14em', color: '#D4B46A', textTransform: 'uppercase' }}>DWARKESH CLOTHING &amp; SHOES</div>
            <div style={{ fontSize: 17, fontWeight: 700 }}>{user ? 'Your Account' : mode === 'login' ? 'Sign In' : 'Create Account'}</div>
          </div>
          <button type="button" onClick={() => setAuthModalOpen(false)} style={{ color: '#F5F1E8', padding: 6 }}><X size={18} /></button>
        </div>

        <div style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {user ? (
            <>
              <div style={{ background: '#fff', border: '1px solid #e5dec9', borderRadius: 12, padding: 14 }}>
                <div style={{ fontSize: 16, fontWeight: 700 }}>{user.name}</div>
                <div style={{ fontSize: 12.5, color: '#6b7280' }}>{user.email}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: '#0F2A47', color: '#D4B46A', textTransform: 'uppercase' }}>
                    {user.role || 'customer'}
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      className="btn-gold"
                      style={{ padding: '4px 12px', fontSize: 11.5 }}
                      onClick={() => { setAuthModalOpen(false); navigate('/admin'); }}
                    >
                      <ShieldCheck size={13} /> Open Studio Admin
                    </button>
                  )}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Package size={14} /> Recent Orders ({orders.length})
                </div>
                {orders.length === 0 ? (
                  <div style={{ fontSize: 12.5, color: '#6b7280', background: '#fff', padding: 14, borderRadius: 10, border: '1px solid #e5dec9' }}>
                    No orders yet.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
                    {orders.slice(0, 6).map((o) => (
                      <div key={o.id} style={{ background: '#fff', border: '1px solid #e5dec9', borderRadius: 10, padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
                        <div>
                          <strong>#{o.order_id}</strong>
                          <div style={{ fontSize: 11, color: '#6b7280', textTransform: 'capitalize' }}>{o.status}</div>
                        </div>
                        <strong>{formatINR(o.total)}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button type="button" className="btn-outline" onClick={async () => { await logout(); toast('Signed out'); setAuthModalOpen(false); }}>
                <LogOut size={14} /> Sign Out
              </button>
            </>
          ) : (
            <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
                <button type="button" onClick={() => setMode('login')} className={mode === 'login' ? 'btn-navy' : 'btn-outline'} style={{ flex: 1 }}>Sign In</button>
                <button type="button" onClick={() => setMode('register')} className={mode === 'register' ? 'btn-navy' : 'btn-outline'} style={{ flex: 1 }}>Register</button>
              </div>
              {mode === 'register' && (
                <>
                  <input className="dwk-input" required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  <input className="dwk-input" placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </>
              )}
              <input className="dwk-input" required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <input className="dwk-input" required type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <button type="submit" disabled={busy} className="btn-gold" style={{ width: '100%', marginTop: 4 }}>
                {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
              <div style={{ fontSize: 11.5, color: '#6b7280', textAlign: 'center', marginTop: 4 }}>
                Same login works across Main Store, Shoes Studio, Admin &amp; POS.
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
