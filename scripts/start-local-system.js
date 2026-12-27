'use strict';

/**
 * DWARKESH CLOTHING & SHOES — Unified One-Click Local System Launcher
 * Uses Node child_process directly so paths containing "&" never break cmd.exe.
 * Starts Backend API + Main Storefront/Admin + all 5 Portals + Desktop POS Renderer.
 */

const { spawn, exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');

const SERVICES = [
  {
    name: 'BACKEND',
    color: '\x1b[36m',
    cwd: path.join(ROOT, 'backend'),
    args: ['server.js'],
    url: 'http://localhost:5000',
    health: 'http://localhost:5000/api/health',
    port: 5000,
  },
  {
    name: 'WEBSITE',
    color: '\x1b[33m',
    cwd: path.join(ROOT, 'frontend'),
    args: ['node_modules/vite/bin/vite.js', '--port', '5173', '--strictPort'],
    url: 'http://localhost:5173',
    port: 5173,
  },
  {
    name: 'SELLER',
    color: '\x1b[35m',
    cwd: path.join(ROOT, 'Others-POETAL', 'seller-portal'),
    args: ['node_modules/vite/bin/vite.js', '--port', '5174', '--strictPort'],
    url: 'http://localhost:5174',
    port: 5174,
  },
  {
    name: 'SOCIAL',
    color: '\x1b[34m',
    cwd: path.join(ROOT, 'Others-POETAL', 'noren-messaging-frontend'),
    args: ['node_modules/vite/bin/vite.js', '--port', '5175', '--strictPort'],
    url: 'http://localhost:5175',
    port: 5175,
  },
  {
    name: 'SUPPORT',
    color: '\x1b[32m',
    cwd: path.join(ROOT, 'Others-POETAL', 'support-portal'),
    args: ['node_modules/vite/bin/vite.js', '--port', '5176', '--strictPort'],
    url: 'http://localhost:5176',
    port: 5176,
  },
  {
    name: 'EMAIL',
    color: '\x1b[95m',
    cwd: path.join(ROOT, 'Others-POETAL', 'email-portal'),
    args: ['node_modules/vite/bin/vite.js', '--port', '5177', '--strictPort'],
    url: 'http://localhost:5177',
    port: 5177,
  },
  {
    name: 'SHIPMENT',
    color: '\x1b[94m',
    cwd: path.join(ROOT, 'Others-POETAL', 'shipment-portal'),
    args: ['node_modules/vite/bin/vite.js', '--port', '5178', '--strictPort'],
    url: 'http://localhost:5178',
    port: 5178,
  },
  {
    name: 'POS-UI',
    color: '\x1b[93m',
    cwd: path.join(ROOT, 'desktop-pos'),
    args: ['node_modules/vite/bin/vite.js', '--port', '5180', '--strictPort'],
    url: 'http://localhost:5180',
    port: 5180,
  },
];

const RESET = '\x1b[0m';
const children = [];
let shuttingDown = false;

function log(prefix, color, line) {
  const clean = String(line || '').trimEnd();
  if (!clean) return;
  console.log(`${color}[${prefix.padEnd(8)}]${RESET} ${clean}`);
}

function waitForUrl(url, timeoutMs = 45000) {
  const start = Date.now();
  return new Promise((resolve) => {
    const probe = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve(true);
      });
      req.setTimeout(2000, () => {
        req.destroy();
        retry();
      });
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
  if (process.platform === 'win32') {
    exec(`start "" "${url}"`);
  } else if (process.platform === 'darwin') {
    exec(`open "${url}"`);
  } else {
    exec(`xdg-open "${url}"`);
  }
}

function startService(svc) {
  const entry = path.join(svc.cwd, svc.args[0]);
  if (!fs.existsSync(entry)) {
    log(svc.name, '\x1b[31m', `SKIPPED (missing ${svc.args[0]} — run npm install in ${path.relative(ROOT, svc.cwd)})`);
    return null;
  }

  const child = spawn(process.execPath, svc.args, {
    cwd: svc.cwd,
    env: {
      ...process.env,
      PORT: svc.name === 'BACKEND' ? '5000' : process.env.PORT,
      VITE_API_URL: svc.name === 'EMAIL' ? 'http://localhost:5000/api' : 'http://localhost:5000/api',
      VITE_BACKEND_URL: 'http://localhost:5000',
      VITE_API_BASE_URL: 'http://localhost:5000',
      VITE_SOCKET_URL: 'http://localhost:5000',
      VITE_SITE_URL: 'http://localhost:5173',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout.on('data', (chunk) => {
    String(chunk).split(/\r?\n/).forEach((l) => log(svc.name, svc.color, l));
  });
  child.stderr.on('data', (chunk) => {
    String(chunk).split(/\r?\n/).forEach((l) => log(svc.name, svc.color, l));
  });
  child.on('exit', (code) => {
    if (!shuttingDown) {
      log(svc.name, '\x1b[31m', `Exited with code ${code}`);
    }
  });

  children.push(child);
  return child;
}

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('\nStopping all DWARKESH CLOTHING & SHOES services...');
  for (const child of children) {
    try {
      if (process.platform === 'win32' && child.pid) {
        exec(`taskkill /PID ${child.pid} /T /F`, () => {});
      } else {
        child.kill('SIGTERM');
      }
    } catch {}
  }
  setTimeout(() => process.exit(0), 1200);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

(async () => {
  console.log('========================================================================');
  console.log('   DWARKESH CLOTHING & SHOES  —  ONE-CLICK LOCAL SYSTEM LAUNCHER');
  console.log('   Managed by Dinesh Global Enterprise Private Limited');
  console.log('========================================================================\n');

  // Launch backend first
  const backendSvc = SERVICES[0];
  startService(backendSvc);
  log('LAUNCHER', '\x1b[37m', 'Waiting for local Backend API on http://localhost:5000 ...');
  const backendReady = await waitForUrl(backendSvc.health, 45000);
  log(
    'LAUNCHER',
    backendReady ? '\x1b[32m' : '\x1b[33m',
    backendReady
      ? 'Backend API is LIVE on http://localhost:5000'
      : 'Backend taking longer than expected — starting frontends now anyway.'
  );

  // Launch all frontend apps & portals in parallel
  for (const svc of SERVICES.slice(1)) {
    startService(svc);
  }

  console.log('\n------------------------------------------------------------------------');
  console.log('  LOCAL URLS READY:');
  console.log('    Backend API        : http://localhost:5000/api/health');
  console.log('    System Monitor     : http://localhost:5000/monitor');
  console.log('    Main Storefront    : http://localhost:5173');
  console.log('    Admin Dashboard    : http://localhost:5173/admin');
  console.log('    Seller Portal      : http://localhost:5174');
  console.log('    Social / Messaging : http://localhost:5175');
  console.log('    Support Portal     : http://localhost:5176');
  console.log('    Email Portal       : http://localhost:5177');
  console.log('    Shipment Portal    : http://localhost:5178');
  console.log('    Desktop POS (Web)  : http://localhost:5180');
  console.log('------------------------------------------------------------------------');
  console.log('  Press Ctrl+C in this window (or run STOP_DWARKESH_SYSTEM.bat) to stop.');
  console.log('------------------------------------------------------------------------\n');

  // Wait for main storefront, then open browser automatically
  const webReady = await waitForUrl('http://localhost:5173', 25000);
  if (webReady) {
    openBrowser('http://localhost:5173');
  }
})();
