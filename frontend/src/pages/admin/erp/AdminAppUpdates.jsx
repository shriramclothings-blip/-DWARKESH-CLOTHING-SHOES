import React, { useEffect, useState, useCallback } from 'react';
import {
  Download, RefreshCw, Smartphone, Monitor, Copy, Check,
  ExternalLink, UploadCloud, ShieldCheck, AlertCircle, Send,
} from 'lucide-react';
import api from '../../../utils/api';

const BACKEND_BASE = (import.meta.env.VITE_BACKEND_URL || 'https://dwarkesh-clothing-shoes.onrender.com').replace(/\/+$/, '');
const GH_REPO = 'shriramclothings-blip/-DWARKESH-CLOTHING-SHOES';

const DIRECT_URLS = {
  posSetup: `${BACKEND_BASE}/api/pos-releases/download/latest?type=nsis&source=website_admin`,
  posPortable: `${BACKEND_BASE}/api/pos-releases/download/latest?type=portable&source=website_admin`,
  posFeed: `${BACKEND_BASE}/api/pos-releases/feed`,
  mobileApk: `${BACKEND_BASE}/api/mobile/releases/download/latest`,
  posActions: `https://github.com/${GH_REPO}/actions/workflows/pos-release.yml`,
  mobileActions: `https://github.com/${GH_REPO}/actions/workflows/android-apk.yml`,
  releasesPage: `https://github.com/${GH_REPO}/releases`,
};

function fmtBytes(n) {
  const v = Number(n || 0);
  if (!v) return '—';
  if (v >= 1024 * 1024) return `${(v / (1024 * 1024)).toFixed(1)} MB`;
  if (v >= 1024) return `${(v / 1024).toFixed(0)} KB`;
  return `${v} B`;
}

function fmtDate(d) {
  if (!d) return '—';
  try { return new Date(d).toLocaleString('en-IN'); } catch { return String(d); }
}

export default function AdminAppUpdates() {
  const [posReleases, setPosReleases] = useState([]);
  const [mobileReleases, setMobileReleases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncingPos, setSyncingPos] = useState(false);
  const [syncingMobile, setSyncingMobile] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [notice, setNotice] = useState(null);

  const [showPosPush, setShowPosPush] = useState(false);
  const [posForm, setPosForm] = useState({ version: '', release_number: '', installer_url: '', portable_url: '', release_notes: '', rollout_stage: 'all', is_mandatory: false });

  const [showMobPush, setShowMobPush] = useState(false);
  const [mobForm, setMobForm] = useState({ version_name: '', version_code: '', apk_url: '', release_notes: '', is_mandatory: false });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [posRes, mobRes] = await Promise.allSettled([
        api.get('/pos/enterprise/releases'),
        api.get('/mobile/releases/history'),
      ]);
      if (posRes.status === 'fulfilled') {
        const cleanPos = (posRes.value.data?.releases || []).filter((r) =>
          r.is_active !== false &&
          r.rollout_stage !== 'disabled' &&
          !/shri-ram-clothing-2\.0\.1|ShriRamClothings/i.test(r.installer_url || '') &&
          !/^SRC-REL-/i.test(r.release_number || '')
        );
        setPosReleases(cleanPos);
      }
      if (mobRes.status === 'fulfilled') {
        const cleanMob = (mobRes.value.data?.releases || []).filter((r) =>
          r.is_active !== false &&
          !/shri-ram-clothing-2\.0\.1|ShriRamClothings/i.test(r.apk_url || '') &&
          !/^SRC-MOB-/i.test(r.release_number || '')
        );
        setMobileReleases(cleanMob);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const copy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {}
  };

  const syncPos = async () => {
    setSyncingPos(true); setNotice(null);
    try {
      await api.get('/pos/enterprise/releases?sync=1');
      await loadAll();
      setNotice({ type: 'ok', text: 'Synced Desktop POS releases from GitHub successfully.' });
    } catch (e) {
      setNotice({ type: 'err', text: e?.response?.data?.message || 'POS GitHub sync failed.' });
    } finally { setSyncingPos(false); }
  };

  const syncMobile = async () => {
    setSyncingMobile(true); setNotice(null);
    try {
      const r = await api.post('/mobile/releases/admin-sync');
      await loadAll();
      setNotice({ type: 'ok', text: `Synced ${r.data?.count || 0} Android APK release(s) from GitHub.` });
    } catch (e) {
      setNotice({ type: 'err', text: e?.response?.data?.message || 'Android GitHub sync failed.' });
    } finally { setSyncingMobile(false); }
  };

  const pushPosUpdate = async (e) => {
    e.preventDefault(); setNotice(null);
    try {
      await api.post('/pos/enterprise/releases', posForm);
      setShowPosPush(false);
      setPosForm({ version: '', release_number: '', installer_url: '', portable_url: '', release_notes: '', rollout_stage: 'all', is_mandatory: false });
      await loadAll();
      setNotice({ type: 'ok', text: 'Desktop POS update pushed live to all connected terminals!' });
    } catch (err) {
      setNotice({ type: 'err', text: err?.response?.data?.message || 'Failed to push POS update.' });
    }
  };

  const pushMobileUpdate = async (e) => {
    e.preventDefault(); setNotice(null);
    try {
      await api.post('/mobile/releases/admin-publish', mobForm);
      setShowMobPush(false);
      setMobForm({ version_name: '', version_code: '', apk_url: '', release_notes: '', is_mandatory: false });
      await loadAll();
      setNotice({ type: 'ok', text: 'Android update pushed live & alert event queued for devices!' });
    } catch (err) {
      setNotice({ type: 'err', text: err?.response?.data?.message || 'Failed to push Android update.' });
    }
  };

  const latestPos = posReleases[0] || null;
  const latestMob = mobileReleases[0] || null;

  const cardStyle = {
    background: '#FFFFFF',
    border: '1px solid #DDD4C2',
    borderRadius: 12,
    padding: 20,
    boxShadow: '0 2px 10px rgba(15,42,71,0.05)',
  };

  const primaryBtn = {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    background: '#0F2A47', color: '#F5F1E8', border: '1px solid #0F2A47',
    padding: '8px 14px', borderRadius: 8, fontSize: 12.5, fontWeight: 600,
    cursor: 'pointer', textDecoration: 'none',
  };

  const goldBtn = {
    ...primaryBtn, background: '#B89347', color: '#0A1D33', borderColor: '#8E6E2F',
  };

  const outlineBtn = {
    ...primaryBtn, background: '#FAF8F3', color: '#0F2A47', borderColor: '#DDD4C2',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header Banner */}
      <div style={{ background: '#0F2A47', borderRadius: 14, padding: '20px 24px', borderBottom: '3px solid #B89347', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div style={{ fontSize: 10.5, letterSpacing: '0.18em', color: '#D4B46A', fontWeight: 700, textTransform: 'uppercase' }}>
            DWARKESH CLOTHING &amp; SHOES · RELEASE CENTER
          </div>
          <h2 style={{ color: '#F5F1E8', fontSize: 22, fontWeight: 700, margin: '4px 0 2px' }}>
            App Updates &amp; Direct Downloads
          </h2>
          <p style={{ color: '#C2CCD8', fontSize: 12.5, margin: 0 }}>
            Manage direct downloads, auto-update feeds, GitHub sync, and dynamic update pushes for Desktop POS &amp; Android Admin App.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <a href={DIRECT_URLS.releasesPage} target="_blank" rel="noreferrer" style={outlineBtn}>
            <ExternalLink size={14} /> GitHub Releases
          </a>
          <button onClick={loadAll} style={goldBtn}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {notice && (
        <div style={{
          padding: '10px 14px', borderRadius: 8, fontSize: 13, fontWeight: 500,
          display: 'flex', alignItems: 'center', gap: 8,
          background: notice.type === 'ok' ? '#DCFCE7' : '#FEE2E2',
          color: notice.type === 'ok' ? '#166534' : '#991B1B',
          border: `1px solid ${notice.type === 'ok' ? '#86EFAC' : '#FCA5A5'}`,
        }}>
          {notice.type === 'ok' ? <ShieldCheck size={16} /> : <AlertCircle size={16} />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Dual App Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
        {/* DESKTOP POS */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: '#0F2A47', color: '#D4B46A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Monitor size={20} />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#0F2A47' }}>Desktop POS (Windows .EXE)</div>
                <div style={{ fontSize: 11.5, color: '#5A6472' }}>Electron Auto-Updater Enabled</div>
              </div>
            </div>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: '#E7EEF5', color: '#0F2A47' }}>
              {latestPos ? `v${latestPos.version}` : 'No Release Yet'}
            </span>
          </div>

          <div style={{ background: '#FAF8F3', border: '1px solid #ECE6D9', borderRadius: 8, padding: 12, fontSize: 12, color: '#3E4C5E', marginBottom: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <div><strong>Source Version:</strong> {latestPos ? `v${latestPos.version}` : 'v1.0.18'}</div>
            <div><strong>Latest Published:</strong> {latestPos ? `v${latestPos.version}` : 'Pending build'}</div>
            <div><strong>Release:</strong> {latestPos?.release_number || '—'}</div>
            <div><strong>Size:</strong> {fmtBytes(latestPos?.file_size_bytes)}</div>
            <div><strong>Downloads:</strong> {latestPos?.download_count ?? 0}</div>
            <div><strong>Rollout:</strong> {latestPos?.rollout_stage || '—'}</div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            <a href={DIRECT_URLS.posSetup} style={primaryBtn}><Download size={14} /> Download Setup .EXE</a>
            <a href={DIRECT_URLS.posPortable} style={outlineBtn}><Download size={14} /> Portable .EXE</a>
            <button onClick={() => copy('posSetup', DIRECT_URLS.posSetup)} style={outlineBtn}>
              {copiedKey === 'posSetup' ? <Check size={14} /> : <Copy size={14} />}
              {copiedKey === 'posSetup' ? 'Copied' : 'Copy Link'}
            </button>
          </div>

          <div style={{ fontSize: 11, color: '#5A6472', background: '#F5F1E8', padding: '7px 10px', borderRadius: 6, marginBottom: 12, wordBreak: 'break-all' }}>
            <strong>Auto-Update Feed:</strong> {DIRECT_URLS.posFeed}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button onClick={syncPos} disabled={syncingPos} style={outlineBtn}>
              <RefreshCw size={13} /> {syncingPos ? 'Syncing...' : 'Sync GitHub'}
            </button>
            <button onClick={() => setShowPosPush(!showPosPush)} style={goldBtn}>
              <Send size={13} /> Push POS Update
            </button>
            <a href={DIRECT_URLS.posActions} target="_blank" rel="noreferrer" style={outlineBtn}>
              <UploadCloud size={13} /> Trigger Build
            </a>
          </div>

          {showPosPush && (
            <form onSubmit={pushPosUpdate} style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #ECE6D9', display: 'grid', gap: 8 }}>
              <input required placeholder="Version (e.g. 1.0.14)" value={posForm.version} onChange={(e) => setPosForm({ ...posForm, version: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #DDD4C2' }} />
              <input placeholder="Release # (optional)" value={posForm.release_number} onChange={(e) => setPosForm({ ...posForm, release_number: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #DDD4C2' }} />
              <input required placeholder="Direct Setup .EXE URL" value={posForm.installer_url} onChange={(e) => setPosForm({ ...posForm, installer_url: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #DDD4C2' }} />
              <input placeholder="Portable .EXE URL (optional)" value={posForm.portable_url} onChange={(e) => setPosForm({ ...posForm, portable_url: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #DDD4C2' }} />
              <textarea placeholder="Release notes" rows={2} value={posForm.release_notes} onChange={(e) => setPosForm({ ...posForm, release_notes: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #DDD4C2' }} />
              <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <input type="checkbox" checked={posForm.is_mandatory} onChange={(e) => setPosForm({ ...posForm, is_mandatory: e.target.checked })} />
                Force mandatory update on all POS terminals
              </label>
              <button type="submit" style={primaryBtn}><Send size={14} /> Publish POS Update Now</button>
            </form>
          )}
        </div>

        {/* ANDROID MOBILE ADMIN */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: '#0F2A47', color: '#D4B46A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Smartphone size={20} />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#0F2A47' }}>Android Admin App (.APK)</div>
                <div style={{ fontSize: 11.5, color: '#5A6472' }}>In-App Self-Update &amp; Push Alerts</div>
              </div>
            </div>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: '#F6EFE0', color: '#8E6E2F' }}>
              {latestMob ? `v${latestMob.version_name} (#${latestMob.version_code})` : 'No Release Yet'}
            </span>
          </div>

          <div style={{ background: '#FAF8F3', border: '1px solid #ECE6D9', borderRadius: 8, padding: 12, fontSize: 12, color: '#3E4C5E', marginBottom: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <div><strong>Source Version:</strong> {latestMob ? `v${latestMob.version_name}+${latestMob.version_code}` : 'v1.0.8+8'}</div>
            <div><strong>Latest Published:</strong> {latestMob ? `v${latestMob.version_name}` : 'Pending build'}</div>
            <div><strong>Release:</strong> {latestMob?.release_number || '—'}</div>
            <div><strong>Size:</strong> {fmtBytes(latestMob?.file_size_bytes)}</div>
            <div><strong>Mandatory:</strong> {latestMob?.is_mandatory ? 'Yes' : 'Optional'}</div>
            <div><strong>Published:</strong> {fmtDate(latestMob?.created_at)}</div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            <a href={DIRECT_URLS.mobileApk} style={primaryBtn}><Download size={14} /> Download Latest .APK</a>
            <button onClick={() => copy('mobileApk', DIRECT_URLS.mobileApk)} style={outlineBtn}>
              {copiedKey === 'mobileApk' ? <Check size={14} /> : <Copy size={14} />}
              {copiedKey === 'mobileApk' ? 'Copied' : 'Copy Link'}
            </button>
          </div>

          <div style={{ fontSize: 11, color: '#5A6472', background: '#F5F1E8', padding: '7px 10px', borderRadius: 6, marginBottom: 12, wordBreak: 'break-all' }}>
            <strong>Check Endpoint:</strong> {BACKEND_BASE}/api/mobile/releases/latest
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button onClick={syncMobile} disabled={syncingMobile} style={outlineBtn}>
              <RefreshCw size={13} /> {syncingMobile ? 'Syncing...' : 'Sync GitHub'}
            </button>
            <button onClick={() => setShowMobPush(!showMobPush)} style={goldBtn}>
              <Send size={13} /> Push Android Update
            </button>
            <a href={DIRECT_URLS.mobileActions} target="_blank" rel="noreferrer" style={outlineBtn}>
              <UploadCloud size={13} /> Trigger Build
            </a>
          </div>

          {showMobPush && (
            <form onSubmit={pushMobileUpdate} style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #ECE6D9', display: 'grid', gap: 8 }}>
              <input required placeholder="Version Name (e.g. 1.0.5)" value={mobForm.version_name} onChange={(e) => setMobForm({ ...mobForm, version_name: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #DDD4C2' }} />
              <input required type="number" placeholder="Version Code (e.g. 5)" value={mobForm.version_code} onChange={(e) => setMobForm({ ...mobForm, version_code: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #DDD4C2' }} />
              <input required placeholder="Direct .APK Download URL" value={mobForm.apk_url} onChange={(e) => setMobForm({ ...mobForm, apk_url: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #DDD4C2' }} />
              <textarea placeholder="Release notes" rows={2} value={mobForm.release_notes} onChange={(e) => setMobForm({ ...mobForm, release_notes: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #DDD4C2' }} />
              <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <input type="checkbox" checked={mobForm.is_mandatory} onChange={(e) => setMobForm({ ...mobForm, is_mandatory: e.target.checked })} />
                Force mandatory update alert on Android app
              </label>
              <button type="submit" style={primaryBtn}><Send size={14} /> Publish Android Update Now</button>
            </form>
          )}
        </div>
      </div>

      {/* Release History Table */}
      <div style={cardStyle}>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0F2A47', margin: '0 0 12px' }}>
          Release History ({loading ? 'Loading...' : `${posReleases.length} POS · ${mobileReleases.length} Android`})
        </h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#FAF8F3', borderBottom: '1px solid #DDD4C2', textAlign: 'left', color: '#5A6472' }}>
                <th style={{ padding: '8px 10px' }}>App</th>
                <th style={{ padding: '8px 10px' }}>Version</th>
                <th style={{ padding: '8px 10px' }}>Release #</th>
                <th style={{ padding: '8px 10px' }}>Size</th>
                <th style={{ padding: '8px 10px' }}>Published</th>
                <th style={{ padding: '8px 10px' }}>Download</th>
              </tr>
            </thead>
            <tbody>
              {[
                ...posReleases.map((r) => ({ key: `p-${r.id}`, app: 'Desktop POS', ver: `v${r.version}`, rel: r.release_number, size: r.file_size_bytes, date: r.published_at || r.created_at, url: `${BACKEND_BASE}/api/pos-releases/download/${r.id}?type=nsis` })),
                ...mobileReleases.map((r) => ({ key: `m-${r.id}`, app: 'Android Admin', ver: `v${r.version_name} (#${r.version_code})`, rel: r.release_number, size: r.file_size_bytes, date: r.created_at, url: r.apk_url })),
              ].map((row) => (
                <tr key={row.key} style={{ borderBottom: '1px solid #ECE6D9' }}>
                  <td style={{ padding: '8px 10px', fontWeight: 600, color: '#0F2A47' }}>{row.app}</td>
                  <td style={{ padding: '8px 10px' }}>{row.ver}</td>
                  <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>{row.rel}</td>
                  <td style={{ padding: '8px 10px' }}>{fmtBytes(row.size)}</td>
                  <td style={{ padding: '8px 10px' }}>{fmtDate(row.date)}</td>
                  <td style={{ padding: '8px 10px' }}>
                    {row.url ? (
                      <a href={row.url} target="_blank" rel="noreferrer" style={{ color: '#8E6E2F', fontWeight: 600, textDecoration: 'none' }}>
                        Download
                      </a>
                    ) : '—'}
                  </td>
                </tr>
              ))}
              {!loading && !posReleases.length && !mobileReleases.length && (
                <tr>
                  <td colSpan={6} style={{ padding: 18, textAlign: 'center', color: '#5A6472' }}>
                    No releases registered yet. Use <strong>Trigger Build</strong> or <strong>Sync GitHub</strong> above to publish your first build.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
