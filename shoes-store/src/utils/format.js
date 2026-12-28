export const formatINR = (val) => {
  const n = Math.round(Number(val || 0));
  return '₹' + n.toLocaleString('en-IN');
};

export const hfUrl = (u, w = 1600) => {
  if (!u) return '';
  const s = String(u);
  if (s.includes('cloudfront.net') && s.includes('hf_')) {
    return `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(s)}&w=${w}&q=85`;
  }
  return s;
};

export const resolveImageUrl = (u) => {
  if (!u) return '';
  const s = String(u).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('data:') || s.startsWith('blob:')) return s;
  const origin = 'https://dwarkesh-clothing-shoes.onrender.com';
  return s.startsWith('/') ? `${origin}${s}` : `${origin}/${s}`;
};

export const effectivePriceOf = (p = {}) => {
  const price = Number(p.price || p.mrp || 0);
  const disc = Number(p.discount_percent || 0);
  if (p.effective_price !== undefined && Number(p.effective_price) > 0) return Math.round(Number(p.effective_price));
  return disc > 0 ? Math.round(price * (1 - disc / 100)) : Math.round(price);
};
