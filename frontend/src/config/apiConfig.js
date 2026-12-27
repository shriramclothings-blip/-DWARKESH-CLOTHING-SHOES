/**
 * API Configuration — Local-First & Environment-Driven
 *
 * Defaults to local backend (http://localhost:5000) for testing.
 * When deploying to production, set VITE_BACKEND_URL, VITE_API_URL,
 * and VITE_SITE_URL in your hosting environment.
 */

const normalize = (u = '') => String(u || '').trim().replace(/\/+$/, '');

export const DEVELOPMENT_BACKEND = {
  url: normalize(import.meta.env.VITE_BACKEND_URL) || 'http://localhost:5000',
  apiUrl: normalize(import.meta.env.VITE_API_URL) || '/api',
  websiteUrl: normalize(import.meta.env.VITE_SITE_URL) || 'http://localhost:5173',
};

export const PRODUCTION_BACKEND = {
  url: normalize(import.meta.env.VITE_BACKEND_URL) || 'http://localhost:5000',
  apiUrl: normalize(import.meta.env.VITE_API_URL) || 'http://localhost:5000/api',
  websiteUrl:
    normalize(import.meta.env.VITE_SITE_URL) ||
    (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173'),
};

export const getBackendConfig = () => {
  const isLocal =
    typeof window === 'undefined' ||
    ['localhost', '127.0.0.1'].includes(window.location.hostname);
  return isLocal ? DEVELOPMENT_BACKEND : PRODUCTION_BACKEND;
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
