import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiProxy = {
    '/api': {
      target: process.env.API_URL || env.API_URL || 'http://localhost:5000',
      changeOrigin: true
    }
  };
  return {
    plugins: [react()],
    server: {
      port: 5173,
      host: true,
      proxy: apiProxy
    },
    preview: {
      port: 5173,
      host: true,
      proxy: apiProxy
    }
  };
});
