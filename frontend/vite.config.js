import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import cesium from 'vite-plugin-cesium';

const PRODUCTION_BACKEND_URL = 'https://dwarkesh-clothing-shoes.onrender.com';
const PRODUCTION_API_URL = 'https://dwarkesh-clothing-shoes.onrender.com/api';
const PRODUCTION_SITE_URL = 'https://dwarkeshclothing.in';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  const isProd = mode === 'production';
  const resolvedBackendUrl = (
    env.VITE_BACKEND_URL ||
    process.env.VITE_BACKEND_URL ||
    (isProd ? PRODUCTION_BACKEND_URL : 'http://localhost:5000')
  ).replace(/\/+$/, '');
  const resolvedApiUrl = (
    env.VITE_API_URL ||
    process.env.VITE_API_URL ||
    (isProd ? PRODUCTION_API_URL : '/api')
  ).replace(/\/+$/, '');
  const resolvedSiteUrl = (
    env.VITE_SITE_URL ||
    process.env.VITE_SITE_URL ||
    (isProd ? PRODUCTION_SITE_URL : 'http://localhost:5173')
  ).replace(/\/+$/, '');

  return {
    plugins: [react(), tailwindcss(), cesium()],
    define: {
      'import.meta.env.VITE_GOOGLE_CLIENT_ID': JSON.stringify(
        env.VITE_GOOGLE_CLIENT_ID ||
          process.env.VITE_GOOGLE_CLIENT_ID ||
          '637562510102-bg275jftoknqm5b5omsnde69su88r6h3.apps.googleusercontent.com'
      ),
      'import.meta.env.VITE_API_URL': JSON.stringify(resolvedApiUrl),
      'import.meta.env.VITE_BACKEND_URL': JSON.stringify(resolvedBackendUrl),
      'import.meta.env.VITE_SITE_URL': JSON.stringify(resolvedSiteUrl),
    },
    optimizeDeps: {
      exclude: ['cesium', '@react-three/drei', '@react-three/fiber', 'three'],
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          secure: false,
        },
      },
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('node_modules/react') ||
              id.includes('node_modules/react-dom') ||
              id.includes('node_modules/react-router-dom')
            ) return 'vendor';
            if (
              id.includes('node_modules/framer-motion') ||
              id.includes('node_modules/lucide-react') ||
              id.includes('node_modules/react-hot-toast')
            ) return 'ui';
            if (id.includes('node_modules/axios')) return 'http';
          },
        },
      },
    },
  };
});
