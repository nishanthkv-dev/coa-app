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
  },
});
