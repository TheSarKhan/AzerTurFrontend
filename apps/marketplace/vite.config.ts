import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// In development the API is proxied, so there is no CORS; deployed builds get VITE_API_URL at build time.
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/react-router|@remix-run/.test(id)) return 'router';
          if (/@tanstack/.test(id)) return 'query';
          if (/react-dom|\/react\/|scheduler/.test(id)) return 'react';
          return undefined;
        },
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY ?? 'http://localhost:8080',
        // same-origin in the browser, so the API must not apply its cross-origin (CORS) rules to proxied development requests
        configure: (proxy) => proxy.on('proxyReq', (req) => req.removeHeader('origin')),
      },
    },
  },
});
