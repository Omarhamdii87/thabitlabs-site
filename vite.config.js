import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  publicDir: false,
  build: {
    outDir: 'public',
    emptyOutDir: false,
    assetsDir: 'assets/v9',
    manifest: true,
    sourcemap: false,
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      input: 'index.html',
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/@astryxdesign') || id.includes('node_modules/@stylexjs')) {
            return 'vendor-astryx';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons';
          }
          if (id.includes('/public/data/')) {
            return 'data-compiled';
          }
        },
      },
    },
  },
  ssr: {
    noExternal: ['lucide-react'],
  },
});
