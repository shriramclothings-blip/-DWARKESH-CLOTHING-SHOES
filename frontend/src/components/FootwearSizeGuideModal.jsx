import { useState, useEffect } from 'react';
import { X, Ruler, CheckCircle2, AlertCircle, Save } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const DEFAULT_ROWS = [
  { size_ind: '3', size_uk: '3', size_us_men: '4', size_us_women: '5', size_eu: '36', foot_length_cm: 22.0 },
  { size_ind: '4', size_uk: '4', size_us_men: '5', size_us_women: '6', size_eu: '37', foot_length_cm: 23.0 },
  { size_ind: '5', size_uk: '5', size_us_men: '6', size_us_women: '7', size_eu: '38', foot_length_cm: 23.5 },
  { size_ind: '6', size_uk: '6', size_us_men: '7', size_us_women: '8', size_eu: '39', foot_length_cm: 24.5 },
  { size_ind: '7', size_uk: '7', size_us_men: '8', size_us_women: '9', size_eu: '40', foot_length_cm: 25.0 },
  { size_ind: '8', size_uk: '8', size_us_men: '9', size_us_women: '10', size_eu: '41-42', foot_length_cm: 26.0 },
  { size_ind: '9', size_uk: '9', size_us_men: '10', size_us_women: '11', size_eu: '42-43', foot_length_cm: 27.0 },
  { size_ind: '10', size_uk: '10', size_us_men: '11', size_us_women: '12', size_eu: '44', foot_length_cm: 28.0 },
  { size_ind: '11', size_uk: '11', size_us_men: '12', size_us_women: '13', size_eu: '45', foot_length_cm: 29.0 },
  { size_ind: '12', size_uk: '12', size_us_men: '13', size_us_women: '14', size_eu: '46', foot_length_cm: 30.0 },
];

export default function FootwearSizeGuideModal({
  open,
  onClose,
  productId = null,
  gender = 'men',
  onSelectSize = null,
  user = null,
}) {
  const [tab, setTab] = useState('finder');
  const [guideData, setGuideData] = useState(null);
  const [unit, setUnit] = useState('cm');
  const [footLen, setFootLen] = useState('26.0');
  const [selGender, setSelGender] = useState(gender === 'women' ? 'women' : 'men');
  const [prefSys, setPrefSys] = useState('IND');
  const [finderRes, setFinderRes] = useState(null);
  const [finding, setFinding] = useState(false);
  const [consentSave, setConsentSave] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (productId) {
      api.get(`/footwear/products/${productId}/size-guide`).then((r) => setGuideData(r.data)).catch(() => {});
    } else {
      Promise.all([
        api.get('/footwear/measurement-guide').catch(() => ({ data: {} })),
        api.get('/footwear/size-charts', { params: { gender: selGender } }).catch(() => ({ data: { size_charts: [] } })),
      ]).then(([g, c]) => {
        setGuideData({
          measurement_guide: g.data?.guide,
          size_chart: c.data?.size_charts?.[0] || null,
          disclaimer: c.data?.size_charts?.[0]?.disclaimer || g.data?.guide?.disclaimer,
        });
      });
    }
  }, [open, productId, selGender]);

  if (!open) return null;

  const entries = guideData?.size_chart?.entries?.length ? guideData.size_chart.entries : DEFAULT_ROWS;
  const steps = guideData?.measurement_guide?.steps_json || [
    { step: 1, title: 'Place paper flat', detail: 'Put a sheet of paper on a hard flat floor against a straight wall.' },
    { step: 2, title: 'Heel against wall', detail: 'Stand naturally with your heel touching the wall.' },
    { step: 3, title: 'Mark longest toe', detail: 'Mark the tip of your longest toe vertically on the paper.' },
    { step: 4, title: 'Measure distance', detail: 'Measure from the heel edge to the mark in centimetres.' },
    { step: 5, title: 'Repeat both feet', detail: 'Always measure both feet — one is often slightly longer.' },
    { step: 6, title: 'Use the larger foot', detail: 'Select your size using the larger measurement.' },
    { step: 7, title: 'Match product chart', detail: 'Compare against this product\'s manufacturer-specific chart.' },
  ];
  const disclaimer =
    guideData?.disclaimer ||
    'International size conversions are illustrative references only and do not guarantee a perfect fit. Sizing varies by brand, manufacturer, toe shape, width, and material.';

  const runFinder = async (e) => {
    e?.preventDefault();
    setFinding(true);
    try {
      const payload = {
        gender: selGender,
        preferred_system: prefSys,
        product_id: productId || undefined,
        ...(unit === 'cm' ? { foot_length_cm: Number(footLen) } : { foot_length_in: Number(footLen) }),
      };
      const r = await api.post('/footwear/size-finder', payload);
      setFinderRes(r.data);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Enter a valid foot length (15–35 cm)');
    } finally {
      setFinding(false);
    }
  };

  const saveOptInMeasurement = async () => {
    if (!user) return toast.error('Please sign in to save your foot measurement.');
    if (!consentSave) return toast.error('Please tick consent before saving your measurement.');
    setSaving(true);
    try {
      const cm = unit === 'cm' ? Number(footLen) : Number((Number(footLen) * 2.54).toFixed(1));
      await api.post('/footwear/my-measurements', {
        effective_cm: cm,
        gender: selGender,
        preferred_system: prefSys,
        consent_saved: true,
      });
      toast.success('Foot measurement saved to your profile.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save measurement.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1200,
        background: 'rgba(10, 29, 51, 0.65)', display: 'flex',
        alignItems: 'center', justifyContent: 'center', padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 760, maxHeight: '90vh', overflowY: 'auto',
          background: '#FAF8F3', borderRadius: 12, border: '1px solid #DDD4C2',
          boxShadow: '0 24px 64px rgba(15,42,71,0.28)',
        }}
      >
        {/* Header */}
        <div style={{ background: '#0F2A47', padding: '18px 22px', borderBottom: '3px solid #B89347', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Ruler size={20} color="#D4B46A" />
            <div>
              <div style={{ fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#D4B46A', fontWeight: 700 }}>
                DWARKESH FOOTWEAR SIZING
              </div>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#F5F1E8' }}>Find Your Footwear Size</h3>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#F5F1E8', cursor: 'pointer', padding: 4 }}>
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid #DDD4C2', background: '#F5F1E8' }}>
          {[
            ['finder', 'Interactive Size Finder'],
            ['chart', 'International Size Chart'],
            ['measure', 'How to Measure'],
          ].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              style={{
                flex: 1, padding: '11px 10px', fontSize: 12.5, fontWeight: 700,
                background: tab === k ? '#FAF8F3' : 'transparent',
                color: tab === k ? '#0F2A47' : '#5A6472',
                border: 'none', borderBottom: tab === k ? '2px solid #B89347' : '2px solid transparent',
                cursor: 'pointer',
              }}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div style={{ padding: 20 }}>
          {/* TAB 1: INTERACTIVE FINDER */}
          {tab === 'finder' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <form onSubmit={runFinder} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, background: '#FFFFFF', padding: 14, borderRadius: 10, border: '1px solid #DDD4C2' }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: '#0F2A47', display: 'block', marginBottom: 4 }}>Foot Length</label>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <input
                      type="number" step="0.1" min={unit === 'cm' ? 15 : 5.9} max={unit === 'cm' ? 35 : 13.8}
                      value={footLen} onChange={(e) => setFootLen(e.target.value)}
                      style={{ flex: 1, padding: 8, borderRadius: 6, border: '1px solid #CBD5E1', minWidth: 0 }}
                    />
                    <select value={unit} onChange={(e) => setUnit(e.target.value)} style={{ padding: '0 6px', borderRadius: 6, border: '1px solid #CBD5E1' }}>
                      <option value="cm">cm</option>
                      <option value="in">in</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: '#0F2A47', display: 'block', marginBottom: 4 }}>Sizing Category</label>
                  <select value={selGender} onChange={(e) => setSelGender(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #CBD5E1' }}>
                    <option value="men">Men&apos;s</option>
                    <option value="women">Women&apos;s</option>
                    <option value="unisex">Unisex</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: '#0F2A47', display: 'block', marginBottom: 4 }}>Preferred System</label>
                  <select value={prefSys} onChange={(e) => setPrefSys(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #CBD5E1' }}>
                    <option value="IND">India (IND)</option>
                    <option value="UK">UK</option>
                    <option value="US_MEN">US Men&apos;s</option>
                    <option value="US_WOMEN">US Women&apos;s</option>
                    <option value="EU">EU</option>
                    <option value="JP_CM">Japan (CM)</option>
                    <option value="MONDOPOINT">Mondopoint (mm)</option>
                  </select>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <button
                    type="submit" disabled={finding}
                    style={{ width: '100%', padding: '9px 14px', borderRadius: 6, background: '#0F2A47', color: '#F5F1E8', border: '1px solid #0F2A47', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}
                  >
                    {finding ? 'Calculating...' : 'Find My Size'}
                  </button>
                </div>
              </form>

              {finderRes?.recommended && (
                <div style={{ background: '#FFFFFF', border: '2px solid #B89347', borderRadius: 10, padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', color: '#8E6E2F', textTransform: 'uppercase' }}>
                        <CheckCircle2 size={13} style={{ display: 'inline', marginRight: 4, verticalAlign: '-2px' }} /> Recommended Reference Size
                      </div>
                      <div style={{ fontSize: 28, fontWeight: 800, color: '#0F2A47', marginTop: 2 }}>
                        {finderRes.recommended.preferred_label}
                      </div>
                      <div style={{ fontSize: 12.5, color: '#5A6472', marginTop: 4 }}>
                        IND {finderRes.recommended.size_ind} · UK {finderRes.recommended.size_uk} · US M {finderRes.recommended.size_us_men} · US W {finderRes.recommended.size_us_women} · EU {finderRes.recommended.size_eu} · {finderRes.recommended.size_cm} cm
                      </div>
                    </div>
                    {onSelectSize && (
                      <button
                        onClick={() => { onSelectSize(finderRes.recommended.size_ind); onClose(); }}
                        style={{ background: '#B89347', color: '#0A1D33', border: 'none', padding: '10px 18px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}
                      >
                        Select Size {finderRes.recommended.size_ind}
                      </button>
                    )}
                  </div>
                  {finderRes.alternatives?.length > 0 && (
                    <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #ECE6D9', fontSize: 12, color: '#3E4C5E' }}>
                      <strong>Alternatives:</strong>{' '}
                      {finderRes.alternatives.map((a) => `${a.relation === 'snugger_option' ? 'Snugger' : 'Roomier'}: IND ${a.size_ind} / EU ${a.size_eu} (${a.size_cm} cm)`).join('  •  ')}
                    </div>
                  )}
                  <div style={{ marginTop: 8, fontSize: 12, color: '#5A6472' }}>{finderRes.note}</div>
                </div>
              )}

              {/* Opt-in save measurement */}
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, fontSize: 12, color: '#5A6472', background: '#F5F1E8', padding: '10px 12px', borderRadius: 8 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input type="checkbox" checked={consentSave} onChange={(e) => setConsentSave(e.target.checked)} />
                  I consent to saving this foot measurement to my Dwarkesh account (optional).
                </label>
                <button
                  type="button" onClick={saveOptInMeasurement} disabled={saving || !consentSave}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 6, border: '1px solid #0F2A47', background: consentSave ? '#0F2A47' : '#CBD5E1', color: '#FFFFFF', fontSize: 11.5, fontWeight: 600, cursor: consentSave ? 'pointer' : 'not-allowed' }}
                >
                  <Save size={12} /> {saving ? 'Saving...' : 'Save Preference'}
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: INTERNATIONAL CHART */}
          {tab === 'chart' && (
            <div style={{ overflowX: 'auto' }}>
              <div style={{ fontSize: 12.5, color: '#5A6472', marginBottom: 10 }}>
                <strong>Chart:</strong> {guideData?.size_chart?.name || 'Dwarkesh International Reference Chart'}
                {guideData?.product?.manufacturer_name ? ` · Manufacturer: ${guideData.product.manufacturer_name}` : ''}
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, background: '#FFFFFF', borderRadius: 8, overflow: 'hidden' }}>
                <thead>
                  <tr style={{ background: '#0F2A47', color: '#F5F1E8', textAlign: 'center' }}>
                    <th style={{ padding: '9px 10px' }}>IND</th>
                    <th style={{ padding: '9px 10px' }}>UK</th>
                    <th style={{ padding: '9px 10px' }}>US Men&apos;s</th>
                    <th style={{ padding: '9px 10px' }}>US Women&apos;s</th>
                    <th style={{ padding: '9px 10px' }}>EU</th>
                    <th style={{ padding: '9px 10px' }}>Foot Length (cm)</th>
                    <th style={{ padding: '9px 10px' }}>Mondopoint</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((row) => (
                    <tr key={row.size_ind} style={{ borderBottom: '1px solid #ECE6D9', textAlign: 'center', background: row.is_half_size ? '#FAF8F3' : '#FFFFFF' }}>
                      <td style={{ padding: '8px 10px', fontWeight: 700, color: '#0F2A47' }}>{row.size_ind}</td>
                      <td style={{ padding: '8px 10px' }}>{row.size_uk || row.size_ind}</td>
                      <td style={{ padding: '8px 10px' }}>{row.size_us_men || '—'}</td>
                      <td style={{ padding: '8px 10px' }}>{row.size_us_women || '—'}</td>
                      <td style={{ padding: '8px 10px' }}>{row.size_eu || '—'}</td>
                      <td style={{ padding: '8px 10px' }}>{row.foot_length_cm ? `${Number(row.foot_length_cm)} cm` : '—'}</td>
                      <td style={{ padding: '8px 10px' }}>{row.mondopoint_mm || (row.foot_length_cm ? `${Math.round(Number(row.foot_length_cm) * 10)} mm` : '—')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: VISUAL MEASUREMENT GUIDE */}
          {tab === 'measure' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, alignItems: 'center' }}>
              <div style={{ background: '#FFFFFF', border: '1px solid #DDD4C2', borderRadius: 10, padding: 16, textAlign: 'center' }}>
                <svg viewBox="0 0 320 180" style={{ width: '100%', maxWidth: 300, height: 'auto' }} aria-label="Foot length measurement diagram">
                  <rect x="20" y="25" width="10" height="130" fill="#0F2A47" />
                  <text x="8" y="95" fontSize="9" fill="#0F2A47" fontWeight="700" transform="rotate(-90 8 95)" textAnchor="middle">WALL</text>
                  <rect x="30" y="135" width="265" height="6" fill="#DDD4C2" />
                  <path d="M35 135 C35 102, 55 82, 105 84 C155 86, 200 66, 240 82 C265 92, 270 112, 260 135 Z" fill="#F5F1E8" stroke="#0F2A47" strokeWidth="2.5" />
                  <line x1="262" y1="60" x2="262" y2="152" stroke="#B89347" strokeWidth="2" strokeDasharray="4 3" />
                  <line x1="30" y1="158" x2="262" y2="158" stroke="#B89347" strokeWidth="2.5" />
                  <polygon points="30,158 38,154 38,162" fill="#B89347" />
                  <polygon points="262,158 254,154 254,162" fill="#B89347" />
                  <text x="146" y="174" fontSize="11" fill="#0F2A47" fontWeight="700" textAnchor="middle">Measure Heel to Longest Toe (cm)</text>
                  <text x="262" y="54" fontSize="9.5" fill="#8E6E2F" fontWeight="700" textAnchor="middle">Mark</text>
                </svg>
              </div>
              <ol style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12.5, color: '#3E4C5E' }}>
                {steps.map((s) => (
                  <li key={s.step}>
                    <strong style={{ color: '#0F2A47' }}>{s.title}:</strong> {s.detail}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Fit Disclaimer */}
          <div style={{ marginTop: 16, padding: '10px 12px', borderRadius: 8, background: '#F6EFE0', border: '1px solid #E5D4AA', fontSize: 11.5, color: '#5A4720', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{disclaimer}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
