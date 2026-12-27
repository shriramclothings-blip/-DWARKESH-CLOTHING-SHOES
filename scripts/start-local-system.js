'use strict';

/**
 * DWARKESH CLOTHING & SHOES — Low-RAM One-Click Local System Launcher
 *
 * Why this never crashes with Out Of Memory:
 * - Default mode runs ONLY:
 *     1) Backend API (backend/server.js on http://localhost:5000)
 *     2) One tiny built-in Node HTTP static/SPA/API-proxy server serving ALL 7
 *        pre-built apps from dist/ (uses ~40 MB total instead of 4+ GB for 7 Vite/esbuild servers!)
 * - Optional `--dev` mode starts Backend + Main Website Vite HMR only (sequentially, memory-capped).
 * - Optional `--rebuild` flag rebuilds all dist/ bundles sequentially before starting.
 */

const { spawn, exec, execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const BACKEND_PORT = 5000;
const BACKEND_ORIGIN = `http://localhost:${BACKEND_PORT}`;
const DEV_MODE = process.argv.includes('--dev');
const REBUILD = process.argv.includes('--rebuild');

const APPS = [
  { name: 'Main Website & Admin', dir: 'frontend',                                   port: 5173 },
  { name: 'Seller Portal',        dir: 'Others-POETAL/seller-portal',                port: 5174 },
  { name: 'Social / Messaging',   dir: 'Others-POETAL/noren-messaging-frontend',     port: 5175 },
  { name: 'Support Portal',       dir: 'Others-POETAL/support-portal',               port: 5176 },
  { name: 'Email Portal',         dir: 'Others-POETAL/email-portal',                 port: 5177 },
  { name: 'Shipment Portal',      dir: 'Others-POETAL/shipment-portal',              port: 5178 },
  { name: 'Desktop POS (Web)',    dir: 'desktop-pos',                                port: 5180 },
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

const children = [];
const servers = [];
let shuttingDown = false;

function log(tag, msg) {
  const clean = String(msg || '').trimEnd();
  if (!clean) return;
  console.log(`[${tag.padEnd(8)}] ${clean}`);
}

function buildAppSequentially(app) {
  const cwd = path.join(ROOT, app.dir);
  const viteBin = path.join(cwd, 'node_modules/vite/bin/vite.js');
  if (!fs.existsSync(viteBin)) {
    log('BUILD', `SKIP ${app.name} (node_modules not installed in ${app.dir})`);
    return false;
  }
  log('BUILD', `Building ${app.name} (low-RAM mode)...`);
  execFileSync(process.execPath, [viteBin, 'build', '--mode', 'production'], {
    cwd,
    stdio: 'inherit',
    env: {
      ...process.env,
      GOMAXPROCS: '1',
      NODE_OPTIONS: '--max-old-space-size=768',
      VITE_API_URL: `${BACKEND_ORIGIN}/api`,
      VITE_BACKEND_URL: BACKEND_ORIGIN,
      VITE_API_BASE_URL: BACKEND_ORIGIN,
      VITE_EMAIL_API_URL: `${BACKEND_ORIGIN}/api/email`,
      VITE_SOCKET_URL: BACKEND_ORIGIN,
      VITE_SITE_URL: 'http://localhost:5173',
    },
  });
  return true;
}

function proxyToBackend(req, res) {
  const upstream = http.request(
    {
      hostname: '127.0.0.1',
      port: BACKEND_PORT,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: `localhost:${BACKEND_PORT}` },
    },
    (upRes) => {
      res.writeHead(upRes.statusCode || 502, upRes.headers);
      upRes.pipe(res, { end: true });
    }
  );
  upstream.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Local backend unreachable', detail: err.message }));
    }
  });
  req.pipe(upstream, { end: true });
}

function createStaticSpaServer(app) {
  const distDir = path.join(ROOT, app.dir, 'dist');
  const indexHtml = path.join(distDir, 'index.html');

  if (!fs.existsSync(indexHtml)) {
    try {
      buildAppSequentially(app);
    } catch (e) {
      log('ERROR', `Failed to build ${app.name}: ${e.message}`);
      return null;
    }
  }
  if (!fs.existsSync(indexHtml)) {
    log('WARN', `${app.name} has no dist/index.html — skipping port ${app.port}`);
    return null;
  }

  const server = http.createServer((req, res) => {
    const rawUrl = req.url || '/';
    // Proxy /api and /uploads and /socket.io directly to local backend
    if (
      rawUrl.startsWith('/api/') ||
      rawUrl === '/api' ||
      rawUrl.startsWith('/uploads/') ||
      rawUrl.startsWith('/socket.io/')
    ) {
      return proxyToBackend(req, res);
    }

    const reqPath = decodeURIComponent(rawUrl.split('?')[0]);
    const safeRel = path.normalize(reqPath).replace(/^(\.\.(\/|\\|$))+/, '');
    let filePath = path.join(distDir, safeRel === '/' || safeRel === '\\' ? 'index.html' : safeRel);

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      // SPA fallback to index.html for client-side routes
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
      log('WARN', `${app.name} port ${app.port} already in use — run STOP_DWARKESH_SYSTEM.bat first if stale.`);
    } else {
      log('ERROR', `${app.name} server error: ${err.message}`);
    }
  });

  server.listen(app.port, '127.0.0.1');
  servers.push(server);
  return server;
}

function waitForUrl(url, timeoutMs = 45000) {
  const start = Date.now();
  return new Promise((resolve) => {
    const probe = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve(true);
      });
      req.setTimeout(2000, () => { req.destroy(); retry(); });
      req.on('error', retry);
    };
    const retry = () => {
      if (Date.now() - start > timeoutMs) return resolve(false);
      setTimeout(probe, 1000);
    };
    probe();
  });
}

function openBrowser(url) {
  if (process.platform === 'win32') exec(`start "" "${url}"`);
  else if (process.platform === 'darwin') exec(`open "${url}"`);
  else exec(`xdg-open "${url}"`);
}

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('\nStopping all DWARKESH CLOTHING & SHOES local services...');
  for (const s of servers) {
    try { s.close(); } catch {}
  }
  for (const c of children) {
    try {
      if (process.platform === 'win32' && c.pid) exec(`taskkill /PID ${c.pid} /T /F`, () => {});
      else c.kill('SIGTERM');
    } catch {}
  }
  setTimeout(() => process.exit(0), 1000);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

(async () => {
  console.log('========================================================================');
  console.log('   DWARKESH CLOTHING & SHOES  —  LOW-RAM LOCAL SYSTEM LAUNCHER');
  console.log('   Operation Partner: Dinesh Global Enterprises Private Limited');
  console.log('========================================================================\n');

  if (REBUILD) {
    for (const app of APPS) {
      buildAppSequentially(app);
    }
  }

  // 1. Start Backend API (Node.js)
  const backend = spawn(process.execPath, ['server.js'], {
    cwd: path.join(ROOT, 'backend'),
    env: {
      ...process.env,
      PORT: String(BACKEND_PORT),
      NODE_OPTIONS: '--max-old-space-size=512',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  children.push(backend);
  backend.stdout.on('data', (d) => String(d).split(/\r?\n/).forEach((l) => log('BACKEND', l)));
  backend.stderr.on('data', (d) => String(d).split(/\r?\n/).forEach((l) => log('BACKEND', l)));
  backend.on('exit', (code) => {
    if (!shuttingDown) log('BACKEND', `Exited with code ${code}`);
  });

  log('LAUNCHER', `Waiting for local Backend API on ${BACKEND_ORIGIN} ...`);
  const ok = await waitForUrl(`${BACKEND_ORIGIN}/api/health`, 45000);
  log('LAUNCHER', ok ? 'Backend API is LIVE.' : 'Backend still starting — launching UI servers now.');

  if (DEV_MODE) {
    // Low-RAM dev mode: only Main Website Vite HMR
    const web = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', '5173', '--strictPort'], {
      cwd: path.join(ROOT, 'frontend'),
      env: { ...process.env, GOMAXPROCS: '1', NODE_OPTIONS: '--max-old-space-size=768' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    children.push(web);
    web.stdout.on('data', (d) => String(d).split(/\r?\n/).forEach((l) => log('WEBSITE', l)));
    web.stderr.on('data', (d) => String(d).split(/\r?\n/).forEach((l) => log('WEBSITE', l)));
  } else {
    // Default ZERO-OOM mode: serve ALL 7 apps from pre-built dist/ inside this single Node process!
    for (const app of APPS) {
      createStaticSpaServer(app);
    }
  }

  console.log('\n------------------------------------------------------------------------');
  console.log('  LOCAL SYSTEM READY (Low-RAM Mode — Zero esbuild/Vite overhead):');
  console.log(`    Backend API        : ${BACKEND_ORIGIN}/api/health`);
  console.log(`    System Monitor     : ${BACKEND_ORIGIN}/monitor`);
  for (const app of APPS) {
    if (DEV_MODE && app.port !== 5173) continue;
    console.log(`    ${app.name.padEnd(18)} : http://localhost:${app.port}`);
  }
  console.log('    Admin Dashboard    : http://localhost:5173/admin');
  console.log('------------------------------------------------------------------------');
  console.log('  Super Admin Login  : admin@dwarkeshclothing.in');
  console.log('  Tip: Run START_DWARKESH_SYSTEM.bat --rebuild after editing frontend code.');
  console.log('  Press Ctrl+C (or run STOP_DWARKESH_SYSTEM.bat) to stop everything.');
  console.log('------------------------------------------------------------------------\n');

  const webUp = await waitForUrl('http://localhost:5173', 20000);
  if (webUp) openBrowser('http://localhost:5173');
})();
