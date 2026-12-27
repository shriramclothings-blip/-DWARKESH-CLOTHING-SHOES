/**
 * DWARKESH CLOTHING & SHOES — API Configuration
 * Production backend: https://dwarkesh-clothing-shoes.onrender.com
 * Local development proxies `/api` to http://localhost:5000.
 */

const normalize = (u = '') => String(u || '').trim().replace(/\/+$/, '');

const DEFAULT_PROD_BACKEND = 'https://dwarkesh-clothing-shoes.onrender.com';

export const PRODUCTION_BACKEND = {
  url: normalize(import.meta.env.VITE_BACKEND_URL) || DEFAULT_PROD_BACKEND,
  apiUrl: normalize(import.meta.env.VITE_API_URL) || `${DEFAULT_PROD_BACKEND}/api`,
  websiteUrl: normalize(import.meta.env.VITE_SITE_URL) || 'https://dwarkeshclothing.in',
};

export const DEVELOPMENT_BACKEND = {
  url: 'http://localhost:5000',
  apiUrl: '/api',
  websiteUrl: 'http://localhost:5173',
};

export const getBackendConfig = () => {
  const isLocal =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname);
  return isLocal && !import.meta.env.PROD ? DEVELOPMENT_BACKEND : PRODUCTION_BACKEND;
};

export const getApiUrl = () => getBackendConfig().apiUrl;

export const validateProductionConfig = () => {
  if (import.meta.env.MODE === 'production') {
    console.log('API base URL:', getApiUrl());
  }
};

export default {
  PRODUCTION_BACKEND,
  DEVELOPMENT_BACKEND,
  getBackendConfig,
  getApiUrl,
  validateProductionConfig,
};
