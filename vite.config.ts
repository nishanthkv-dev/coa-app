import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5175,
    strictPort: false,
  },
  build: {
    target: ['es2019', 'chrome79'],
    outDir: 'dist',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (normalized.includes('/node_modules/pdfjs-dist/')) {
            return 'pdfjs-dist';
          }
          if (
            normalized.includes('/node_modules/firebase/') ||
            normalized.includes('/node_modules/@firebase/')
          ) {
            return 'firebase';
          }
          if (normalized.includes('/node_modules/lucide-react/')) {
            return 'lucide-react';
          }
          return undefined;
        },
      },
    },
  },
});
