import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 5173,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true,
          secure: false,
        },
      },
    },
    build: {
      // The app bundle is large because jsPDF/html2canvas/recharts are imported
      // at module level. Setting a higher limit suppresses the warning until
      // those imports are converted to dynamic imports().
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks: {
            // Split heavy libraries into their own cached chunks.
            // The main app chunk stays large but browsers cache these separately.
            'chunk-jspdf':       ['jspdf'],
            'chunk-html2canvas': ['html2canvas'],
            'chunk-recharts':    ['recharts'],
            'chunk-papaparse':   ['papaparse'],
            'chunk-lucide':      ['lucide-react'],
            'chunk-sentry':      ['@sentry/react'],
          },
        },
      },
    },
  };
});
