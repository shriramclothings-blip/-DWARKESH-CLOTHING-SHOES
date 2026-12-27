#!/usr/bin/env node

/**
 * Build-time configuration validator (Environment-Driven)
 * Verifies required configuration files exist without hardcoding any legacy cloud URL.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('\nValidating frontend configuration...\n');

const requiredFiles = [
  { rel: '../vite.config.js', label: 'vite.config.js' },
  { rel: '../src/utils/api.js', label: 'src/utils/api.js' },
  { rel: '../src/config/apiConfig.js', label: 'src/config/apiConfig.js' },
];

for (const item of requiredFiles) {
  const fp = path.join(__dirname, item.rel);
  if (!fs.existsSync(fp)) {
    console.error(`ERROR: ${item.label} not found!`);
    process.exit(1);
  }
  console.log(`OK: ${item.label}`);
}

const envPath = path.join(__dirname, '..', '.env.production');
if (fs.existsSync(envPath)) {
  const envText = fs.readFileSync(envPath, 'utf8');
  if (/dwarkesh-clothing-shoes-2-0-1\.onrender\.com/i.test(envText)) {
    console.error('ERROR: .env.production still references the old Render backend URL!');
    process.exit(1);
  }
  console.log('OK: .env.production (no legacy backend URL)');
}

console.log('\nALL CONFIGURATION CHECKS PASSED!\n');
process.exit(0);
