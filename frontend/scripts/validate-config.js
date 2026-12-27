#!/usr/bin/env node

/**
 * Build-time configuration validator
 * Ensures production builds target the official Dwarkesh Clothing & Shoes backend.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REQUIRED_BACKEND_URL = 'https://dwarkesh-clothing-shoes.onrender.com';
const REQUIRED_API_URL = `${REQUIRED_BACKEND_URL}/api`;

console.log('\nValidating Dwarkesh Clothing & Shoes production configuration...\n');

const checks = [
  { rel: '../.env.production', label: '.env.production', mustContain: REQUIRED_API_URL },
  { rel: '../vite.config.js', label: 'vite.config.js', mustContain: REQUIRED_BACKEND_URL },
  { rel: '../src/utils/api.js', label: 'src/utils/api.js', mustContain: REQUIRED_API_URL },
  { rel: '../src/config/apiConfig.js', label: 'src/config/apiConfig.js', mustContain: REQUIRED_BACKEND_URL },
];

for (const c of checks) {
  const fp = path.join(__dirname, c.rel);
  if (!fs.existsSync(fp)) {
    console.error(`ERROR: ${c.label} not found!`);
    process.exit(1);
  }
  const text = fs.readFileSync(fp, 'utf8');
  if (!text.includes(c.mustContain)) {
    console.error(`ERROR: ${c.label} missing required URL: ${c.mustContain}`);
    process.exit(1);
  }
  console.log(`OK: ${c.label}`);
}

console.log(`\nALL CONFIGURATION CHECKS PASSED!`);
console.log(`Production Backend: ${REQUIRED_BACKEND_URL}\n`);
process.exit(0);
