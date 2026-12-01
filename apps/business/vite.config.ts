import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// In development the API is proxied, so there is no CORS and the same relative paths work in production behind nginx.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/recharts|d3-|victory-vendor|decimal\.js-light|eventemitter3|fast-equals|reselect|immer/.test(id)) return 'charts';
          if (/react-router|@remix-run/.test(id)) return 'router';
          if (/@tanstack/.test(id)) return 'query';
          if (/qrcode/.test(id)) return 'qrcode';
          if (/react-dom|\/react\/|scheduler/.test(id)) return 'react';
          return undefined;
        },
      },
    },
  },
  server: { proxy: { '/api': process.env.VITE_API_PROXY ?? 'http://localhost:8080' } },
});
