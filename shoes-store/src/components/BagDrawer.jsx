import { useState } from 'react';
import { X, ShoppingBag, Trash2, Plus, Minus, Truck, CheckCircle2, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { formatINR, hfUrl, resolveImageUrl } from '../utils/format';
import { FREE_SHIPPING_THRESHOLD, OPERATION_PARTNER } from '../config/themes';

export default function BagDrawer() {
  const { user, setAuthModalOpen } = useAuth();
  const {
    bagOpen, setBagOpen, bagItems, bagSubtotal, freeShipPct, freeShipUnlocked,
    updateBagQty, removeFromBag, clearBag,
  } = useStore();

  const [step, setStep] = useState('bag'); // 'bag' | 'checkout' | 'success'
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [placing, setPlacing] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [addr, setAddr] = useState({
    full_name: user?.name || '',
    mobile: user?.phone || '',
    email: user?.email || '',
    address: '',
    city: '',
    state: 'Gujarat',
    pincode: '',
    payment_method: 'cod',
  });

  if (!bagOpen) return null;

  const shippingFee = freeShipUnlocked || bagSubtotal === 0 ? 0 : 99;
  const total = Math.max(0, bagSubtotal - discount + shippingFee);

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    if (!user) return toast.error('Sign in to apply coupon codes');
    try {
      const res = await api.post('/orders/coupon/validate', { code: couponCode.trim(), subtotal: bagSubtotal });
      setDiscount(Number(res.data?.discount || 0));
      toast.success(`Coupon applied: ${formatINR(res.data?.discount || 0)} off`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid coupon code');
    }
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    if (!user) {
      setBagOpen(false);
      setAuthModalOpen(true);
      toast('Please sign in to complete your order');
      return;
    }
    const liveItems = bagItems.filter((x) => x.product_id && x.variant_id && !x.isShowcaseDemo);
    if (!liveItems.length) {
      toast.error('Preview items cannot be ordered. Upload live products in Studio Admin or pick from Live Catalog.');
      return;
    }
    setPlacing(true);
    try {
      const res = await api.post('/orders', {
        ...addr,
        coupon_code: couponCode.trim() || undefined,
        items: liveItems.map((i) => ({ product_id: i.product_id, variant_id: i.variant_id, quantity: i.quantity })),
      });
      setOrderId(res.data?.order_id || res.data?.order?.order_id || 'CONFIRMED');
      await clearBag();
      setStep('success');
      toast.success('Order placed successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not place order');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="overlay-backdrop" onClick={() => setBagOpen(false)}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ background: '#0F2A47', color: '#F5F1E8', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShoppingBag size={18} color="#D4B46A" />
            <div>
              <div style={{ fontSize: 10, letterSpacing: '0.12em', color: '#D4B46A', fontWeight: 700, textTransform: 'uppercase' }}>
                DWARKESH SHOES
              </div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                {step === 'checkout' ? 'Checkout' : step === 'success' ? 'Order Confirmed' : `Your Bag (${bagItems.reduce((s, i) => s + i.quantity, 0)})`}
              </div>
            </div>
          </div>
          <button type="button" onClick={() => { setStep('bag'); setBagOpen(false); }} style={{ color: '#F5F1E8', padding: 6 }}>
            <X size={18} />
          </button>
        </div>

        {/* Free shipping progress */}
        {step === 'bag' && (
          <div style={{ padding: '12px 20px', background: '#EFE8D6', borderBottom: '1px solid #dfd5bc' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
              <Truck size={14} color="#0F2A47" />
              {freeShipUnlocked
                ? 'Free Express Shipping unlocked!'
                : `Add ${formatINR(FREE_SHIPPING_THRESHOLD - bagSubtotal)} more for Free Express Shipping`}
            </div>
            <div style={{ height: 7, borderRadius: 999, background: '#fff', overflow: 'hidden' }}>
              <div style={{ width: `${freeShipPct}%`, height: '100%', background: freeShipUnlocked ? '#15803d' : '#0F2A47', transition: 'width 0.5s' }} />
            </div>
          </div>
        )}

        <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {step === 'success' && (
            <div style={{ textAlign: 'center', padding: '42px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <CheckCircle2 size={48} color="#15803d" />
              <h3 style={{ fontSize: 20, fontWeight: 700 }}>Order Placed!</h3>
              <p style={{ fontSize: 13.5, color: '#4b5563' }}>
                Order ID: <strong>#{orderId}</strong><br />
                Synced directly to DWARKESH Warehouse, Shipment Portal &amp; Billing System.
              </p>
              <button type="button" className="btn-navy" onClick={() => { setStep('bag'); setBagOpen(false); }}>
                Continue Exploring
              </button>
            </div>
          )}

          {step === 'bag' && bagItems.length === 0 && (
            <div style={{ textAlign: 'center', padding: '56px 16px', color: '#6b7280' }}>
              <ShoppingBag size={36} style={{ opacity: 0.35, marginBottom: 10 }} />
              <p style={{ fontWeight: 600 }}>Your footwear bag is empty.</p>
              <p style={{ fontSize: 12.5, marginTop: 4 }}>Pick a signature pair from the Stage or browse the Catalog.</p>
            </div>
          )}

          {step === 'bag' && bagItems.map((item) => (
            <div key={item.key} style={{ display: 'flex', gap: 12, background: '#fff', padding: 12, borderRadius: 12, border: '1px solid #e5dec9' }}>
              <img
                src={hfUrl(resolveImageUrl(item.image_url), 240) || 'https://placehold.co/72x72/F5F1E8/0F2A47?text=SHOE'}
                alt={item.title}
                style={{ width: 68, height: 68, objectFit: 'contain', borderRadius: 9, background: '#FAF7F0', padding: 4, flexShrink: 0 }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                <div style={{ fontSize: 11.5, color: '#6b7280', marginTop: 2 }}>
                  {[item.color, item.size].filter(Boolean).join(' · ')}
                  {item.isShowcaseDemo && <span style={{ marginLeft: 6, fontSize: 10, color: '#92400e', background: '#fef3c7', padding: '1px 6px', borderRadius: 99 }}>Studio Preview</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{formatINR(item.price * item.quantity)}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button type="button" onClick={() => updateBagQty(item, item.quantity - 1)} style={{ width: 24, height: 24, borderRadius: 6, border: '1px solid #d7ceb9', display: 'grid', placeItems: 'center' }}><Minus size={12} /></button>
                    <span style={{ fontSize: 12.5, fontWeight: 700, minWidth: 16, textAlign: 'center' }}>{item.quantity}</span>
                    <button type="button" onClick={() => updateBagQty(item, item.quantity + 1)} style={{ width: 24, height: 24, borderRadius: 6, border: '1px solid #d7ceb9', display: 'grid', placeItems: 'center' }}><Plus size={12} /></button>
                    <button type="button" onClick={() => removeFromBag(item)} style={{ color: '#dc2626', marginLeft: 4 }}><Trash2 size={14} /></button>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {step === 'checkout' && (
            <form id="dwk-checkout-form" onSubmit={placeOrder} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input className="dwk-input" required placeholder="Full Name *" value={addr.full_name} onChange={(e) => setAddr({ ...addr, full_name: e.target.value })} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input className="dwk-input" required placeholder="Mobile *" value={addr.mobile} onChange={(e) => setAddr({ ...addr, mobile: e.target.value })} />
                <input className="dwk-input" required type="email" placeholder="Email *" value={addr.email} onChange={(e) => setAddr({ ...addr, email: e.target.value })} />
              </div>
              <textarea className="dwk-input" required rows={2} placeholder="Street Address / Landmark *" value={addr.address} onChange={(e) => setAddr({ ...addr, address: e.target.value })} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                <input className="dwk-input" required placeholder="City *" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} />
                <input className="dwk-input" required placeholder="State *" value={addr.state} onChange={(e) => setAddr({ ...addr, state: e.target.value })} />
                <input className="dwk-input" required placeholder="Pincode *" value={addr.pincode} onChange={(e) => setAddr({ ...addr, pincode: e.target.value })} />
              </div>
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>Payment Method</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[['cod', 'Cash on Delivery'], ['upi', 'UPI / Online']].map(([m, lbl]) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setAddr({ ...addr, payment_method: m })}
                      className={addr.payment_method === m ? 'btn-navy' : 'btn-outline'}
                      style={{ flex: 1, fontSize: 12 }}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ fontSize: 11, color: '#6b7280', paddingTop: 4 }}>
                Operation Partner: {OPERATION_PARTNER}
              </div>
            </form>
          )}
        </div>

        {step !== 'success' && bagItems.length > 0 && (
          <div style={{ padding: 18, borderTop: '1px solid #e5dec9', background: '#fff', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {step === 'bag' && (
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="dwk-input" placeholder="Coupon / Employee code" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} />
                <button type="button" className="btn-outline" onClick={applyCoupon}>Apply</button>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>Subtotal</span><strong>{formatINR(bagSubtotal)}</strong>
            </div>
            {discount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#15803d' }}>
                <span>Discount</span><strong>-{formatINR(discount)}</strong>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>Shipping</span><strong>{shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 700, paddingTop: 6, borderTop: '1px dashed #d7ceb9' }}>
              <span>Total</span><span>{formatINR(total)}</span>
            </div>

            {step === 'bag' ? (
              <button type="button" className="btn-navy" style={{ width: '100%' }} onClick={() => setStep('checkout')}>
                Proceed to Checkout <ArrowRight size={15} />
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn-outline" onClick={() => setStep('bag')}>Back</button>
                <button type="submit" form="dwk-checkout-form" disabled={placing} className="btn-gold" style={{ flex: 1 }}>
                  {placing ? 'Placing Order...' : `Place Order (${formatINR(total)})`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
