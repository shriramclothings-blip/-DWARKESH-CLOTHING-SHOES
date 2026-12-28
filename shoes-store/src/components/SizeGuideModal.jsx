import { useState, useEffect } from 'react';
import { X, Ruler, Sparkles, Info } from 'lucide-react';
import api from '../utils/api';
import { useStore } from '../context/StoreContext';
import { FOOTWEAR_WHOLE_SIZES, FOOTWEAR_INTL_MAP } from '../config/themes';

const FALLBACK_ROWS = FOOTWEAR_WHOLE_SIZES.map((ind) => ({
  size_ind: ind,
  size_uk: ind,
  size_us_men: FOOTWEAR_INTL_MAP[ind].us_m,
  size_us_women: FOOTWEAR_INTL_MAP[ind].us_w,
  size_eu: FOOTWEAR_INTL_MAP[ind].eu,
  foot_length_cm: FOOTWEAR_INTL_MAP[ind].cm,
}));

const MEASURE_STEPS = [
  'Place a blank sheet of paper on a hard flat surface against a wall.',
  'Stand naturally with your heel firmly touching the wall.',
  'Mark the longest point of your foot (usually the big toe) on the paper.',
  'Measure the distance from the heel edge to the mark in centimetres.',
  'Repeat the same measurement for both feet.',
  'Use the larger measurement to select your footwear size.',
  'Compare the measurement with the selected product chart below.',
];

export default function SizeGuideModal() {
  const { sizeGuideOpen, setSizeGuideOpen, sizeGuideProductId } = useStore();
  const [tab, setTab] = useState('chart');
  const [gender, setGender] = useState('men');
  const [preferredSystem, setPreferredSystem] = useState('IND');
  const [footCm, setFootCm] = useState('');
  const [finderResult, setFinderResult] = useState(null);
  const [guideData, setGuideData] = useState(null);
  const [loadingFinder, setLoadingFinder] = useState(false);

  useEffect(() => {
    if (!sizeGuideOpen) return;
    setFinderResult(null);
    if (sizeGuideProductId) {
      api.get(`/footwear/products/${sizeGuideProductId}/size-guide`)
        .then((r) => setGuideData(r.data))
        .catch(() => setGuideData(null));
    } else {
      api.get('/footwear/size-charts', { params: { gender } })
        .then((r) => {
          const list = Array.isArray(r.data?.size_charts) ? r.data.size_charts : [];
          setGuideData({ size_chart: list[0] || null });
        })
        .catch(() => setGuideData(null));
    }
  }, [sizeGuideOpen, sizeGuideProductId, gender]);

  if (!sizeGuideOpen) return null;

  const entries = guideData?.size_chart?.entries?.length ? guideData.size_chart.entries : FALLBACK_ROWS;

  const runFinder = async (e) => {
    e.preventDefault();
    const len = Number(footCm);
    if (!len || len < 15 || len > 35) return;
    setLoadingFinder(true);
    try {
      const res = await api.post('/footwear/size-finder', {
        foot_length_cm: len,
        gender,
        preferred_system: preferredSystem,
        product_id: sizeGuideProductId || undefined,
      });
      setFinderResult(res.data);
    } catch {
      // Local fallback matching illustrative reference chart
      const closest = entries.reduce((best, row) => {
        const diff = Math.abs(Number(row.foot_length_cm) - len);
        return diff < best.diff ? { row, diff } : best;
      }, { row: entries[0], diff: 999 }).row;
      setFinderResult({
        recommended: closest,
        disclaimer: 'International size conversions are illustrative references only and do not guarantee a perfect fit.',
      });
    } finally {
      setLoadingFinder(false);
    }
  };

  return (
    <div className="overlay-backdrop center" onClick={() => setSizeGuideOpen(false)}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ background: '#0F2A47', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#F5F1E8' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Ruler size={18} color="#D4B46A" />
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.14em', color: '#D4B46A', textTransform: 'uppercase' }}>
                DWARKESH Footwear Studio
              </div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>Find Your Footwear Size</div>
            </div>
          </div>
          <button type="button" onClick={() => setSizeGuideOpen(false)} style={{ color: '#F5F1E8', padding: 6 }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, padding: '12px 20px', borderBottom: '1px solid #e5dec9', background: '#fff', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {[
              ['chart', 'International Chart'],
              ['finder', 'Interactive Size Finder'],
              ['measure', 'How to Measure'],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={tab === k ? 'btn-navy' : 'btn-outline'}
                style={{ padding: '6px 12px', fontSize: 12 }}
              >
                {lbl}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {['men', 'women'].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                style={{
                  padding: '5px 11px', borderRadius: 999, fontSize: 11.5, fontWeight: 700, textTransform: 'capitalize',
                  border: gender === g ? '1.5px solid #B89347' : '1px solid #d7ceb9',
                  background: gender === g ? '#F6EFE0' : '#fff',
                  color: '#0F2A47',
                }}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {tab === 'chart' && (
            <>
              <div style={{ overflowX: 'auto', border: '1px solid #e5dec9', borderRadius: 12, background: '#fff' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#0F2A47', color: '#F5F1E8', textAlign: 'left' }}>
                      <th style={{ padding: '10px 12px' }}>IND / UK</th>
                      <th style={{ padding: '10px 12px' }}>US Men</th>
                      <th style={{ padding: '10px 12px' }}>US Women</th>
                      <th style={{ padding: '10px 12px' }}>EU</th>
                      <th style={{ padding: '10px 12px' }}>Foot Length (cm)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((row, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #f0eadc', background: idx % 2 ? '#FAF7F0' : '#fff' }}>
                        <td style={{ padding: '9px 12px', fontWeight: 700 }}>{row.size_ind || row.size_uk}</td>
                        <td style={{ padding: '9px 12px' }}>{row.size_us_men || row.size_us || '—'}</td>
                        <td style={{ padding: '9px 12px' }}>{row.size_us_women || '—'}</td>
                        <td style={{ padding: '9px 12px' }}>{row.size_eu || '—'}</td>
                        <td style={{ padding: '9px 12px', fontWeight: 600 }}>{row.foot_length_cm || '—'} cm</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'finder' && (
            <form onSubmit={runFinder} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 5 }}>Foot Length (cm)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="15"
                    max="35"
                    required
                    value={footCm}
                    onChange={(e) => setFootCm(e.target.value)}
                    placeholder="e.g. 26.0"
                    className="dwk-input"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 5 }}>Preferred System</label>
                  <select value={preferredSystem} onChange={(e) => setPreferredSystem(e.target.value)} className="dwk-input">
                    <option value="IND">India (IND)</option>
                    <option value="UK">UK</option>
                    <option value="US_MEN">US Men&apos;s</option>
                    <option value="US_WOMEN">US Women&apos;s</option>
                    <option value="EU">EU</option>
                  </select>
                </div>
              </div>
              <button type="submit" disabled={loadingFinder} className="btn-gold" style={{ width: 'fit-content' }}>
                <Sparkles size={14} /> {loadingFinder ? 'Calculating...' : 'Find Recommended Size'}
              </button>

              {finderResult?.recommended && (
                <div style={{ padding: 16, borderRadius: 12, background: '#0F2A47', color: '#F5F1E8' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: '#D4B46A', textTransform: 'uppercase' }}>
                    Suggested Match
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
                    UK / IND {finderResult.recommended.size_uk || finderResult.recommended.size_ind}
                  </div>
                  <div style={{ fontSize: 13, color: '#C7D3E3', marginTop: 4 }}>
                    EU {finderResult.recommended.size_eu} · US Men {finderResult.recommended.size_us_men || finderResult.recommended.size_us || '—'} · US Women {finderResult.recommended.size_us_women || '—'} · {finderResult.recommended.foot_length_cm} cm
                  </div>
                </div>
              )}
            </form>
          )}

          {tab === 'measure' && (
            <ol style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.55 }}>
              {MEASURE_STEPS.map((st, idx) => (
                <li key={idx}><strong>Step {idx + 1}:</strong> {st}</li>
              ))}
            </ol>
          )}

          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '10px 12px', borderRadius: 10, background: '#EFE8D6', fontSize: 11.5, color: '#4B4435' }}>
            <Info size={14} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              International conversions are illustrative references and do not guarantee an exact fit. Sizing may vary by brand, material, toe shape, width, and manufacturer.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
