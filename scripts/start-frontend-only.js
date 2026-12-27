'use strict';

/**
 * DWARKESH CLOTHING & SHOES — Frontend-Only Low-RAM Launcher
 * Connects directly to the live online Render backend:
 *   https://dwarkesh-clothing-shoes.onrender.com
 *
 * No local backend process is started. All 7 apps serve from pre-built dist/
 * inside a single Node HTTP process (~40 MB RAM total).
 */

const { exec, execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');

const ROOT = path.resolve(__dirname, '..');
const CLOUD_BACKEND = 'https://dwarkesh-clothing-shoes.onrender.com';
const CLOUD_HOST = 'dwarkesh-clothing-shoes.onrender.com';
const REBUILD = process.argv.includes('--rebuild');

const APPS = [
  { name: 'Main Website & Admin', dir: 'frontend',                               port: 5173 },
  { name: 'Seller Portal',        dir: 'Others-POETAL/seller-portal',            port: 5174 },
  { name: 'Social / Messaging',   dir: 'Others-POETAL/noren-messaging-frontend', port: 5175 },
  { name: 'Support Portal',       dir: 'Others-POETAL/support-portal',           port: 5176 },
  { name: 'Email Portal',         dir: 'Others-POETAL/email-portal',             port: 5177 },
  { name: 'Shipment Portal',      dir: 'Others-POETAL/shipment-portal',          port: 5178 },
  { name: 'Desktop POS (Web)',    dir: 'desktop-pos',                            port: 5180 },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.wav': 'audio/wav',
};

const servers = [];

function buildAppSequentially(app) {
  const cwd = path.join(ROOT, app.dir);
  const viteBin = path.join(cwd, 'node_modules/vite/bin/vite.js');
  if (!fs.existsSync(viteBin)) {
    console.log(`[SKIP    ] ${app.name} (node_modules missing in ${app.dir})`);
    return;
  }
  console.log(`[BUILD   ] Building ${app.name} -> ${CLOUD_BACKEND} ...`);
  execFileSync(process.execPath, [viteBin, 'build', '--mode', 'production'], {
    cwd,
    stdio: 'inherit',
    env: {
      ...process.env,
      GOMAXPROCS: '1',
      NODE_OPTIONS: '--max-old-space-size=768',
      VITE_API_URL: `${CLOUD_BACKEND}/api`,
      VITE_BACKEND_URL: CLOUD_BACKEND,
      VITE_API_BASE_URL: CLOUD_BACKEND,
      VITE_EMAIL_API_URL: `${CLOUD_BACKEND}/api/email`,
      VITE_SOCKET_URL: CLOUD_BACKEND,
      VITE_SITE_URL: 'https://dwarkeshclothing.in',
    },
  });
}

function proxyToCloud(req, res) {
  const headers = { ...req.headers, host: CLOUD_HOST };
  delete headers['accept-encoding'];
  const upstream = https.request(
    {
      hostname: CLOUD_HOST,
      port: 443,
      path: req.url,
      method: req.method,
      headers,
    },
    (upRes) => {
      res.writeHead(upRes.statusCode || 502, upRes.headers);
      upRes.pipe(res, { end: true });
    }
  );
  upstream.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Online backend unreachable', detail: err.message }));
    }
  });
  req.pipe(upstream, { end: true });
}

function startSpa(app) {
  const distDir = path.join(ROOT, app.dir, 'dist');
  const indexHtml = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexHtml)) {
    buildAppSequentially(app);
  }
  if (!fs.existsSync(indexHtml)) {
    console.log(`[WARN    ] ${app.name} has no dist/index.html — skipping port ${app.port}`);
    return;
  }

  const server = http.createServer((req, res) => {
    const rawUrl = req.url || '/';
    if (
      rawUrl.startsWith('/api/') ||
      rawUrl === '/api' ||
      rawUrl.startsWith('/uploads/') ||
      rawUrl.startsWith('/socket.io/')
    ) {
      return proxyToCloud(req, res);
    }

    const reqPath = decodeURIComponent(rawUrl.split('?')[0]);
    const safeRel = path.normalize(reqPath).replace(/^(\.\.(\/|\\|$))+/, '');
    let filePath = path.join(distDir, safeRel === '/' || safeRel === '\\' ? 'index.html' : safeRel);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = indexHtml;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    });
    fs.createReadStream(filePath).pipe(res);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`[WARN    ] Port ${app.port} (${app.name}) already in use — run STOP_DWARKESH_SYSTEM.bat first.`);
    } else {
      console.log(`[ERROR   ] ${app.name}: ${err.message}`);
    }
  });

  server.listen(app.port, '127.0.0.1');
  servers.push(server);
}

function shutdown() {
  console.log('\nStopping Dwarkesh frontend servers...');
  for (const s of servers) {
    try { s.close(); } catch {}
  }
  setTimeout(() => process.exit(0), 500);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

console.log('========================================================================');
console.log('   DWARKESH CLOTHING & SHOES  —  FRONTEND-ONLY LAUNCHER');
console.log('   Operation Partner: Dinesh Global Enterprises Private Limited');
console.log(`   Online Backend : ${CLOUD_BACKEND}`);
console.log('========================================================================\n');

if (REBUILD) {
  for (const app of APPS) buildAppSequentially(app);
}

for (const app of APPS) startSpa(app);

console.log('  LOCAL FRONTEND URLS (No Local Backend Needed):');
for (const app of APPS) {
  console.log(`    ${app.name.padEnd(20)} : http://localhost:${app.port}`);
}
console.log('    Admin Dashboard      : http://localhost:5173/admin');
console.log('    App Updates & DL     : http://localhost:5173/admin  (Releases tab)');
console.log('------------------------------------------------------------------------');
console.log('  Tip: Run START_FRONTEND_ONLY.bat --rebuild after editing UI code.');
console.log('  Press Ctrl+C to stop.\n');

setTimeout(() => {
  if (process.platform === 'win32') exec('start "" "http://localhost:5173"');
}, 800);
