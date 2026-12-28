import axios from 'axios';

export const TOKEN_KEY = 'dwk_shoes_token';
export const PRODUCTION_API_URL = 'https://dwarkesh-clothing-shoes.onrender.com/api';

const baseURL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.MODE === 'production' ? PRODUCTION_API_URL : '/api')
).trim().replace(/\/+$/, '');

export const api = axios.create({
  baseURL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token =
    localStorage.getItem(TOKEN_KEY) ||
    localStorage.getItem('noren_token') ||
    localStorage.getItem('src_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      const url = String(err.config?.url || '');
      // Soft-clear stale tokens without forcing public storefront visitors away
      if (/\/auth\/me/i.test(url)) {
        localStorage.removeItem(TOKEN_KEY);
      }
    }
    return Promise.reject(err);
  }
);

export const MAIN_SITE_URL = (import.meta.env.VITE_MAIN_SITE_URL || 'https://www.dwarkeshclothing.in').replace(/\/+$/, '');

export default api;
