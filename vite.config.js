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
    rollupOptions: {
      input: 'index.html',
    },
  },
  ssr: {
    noExternal: ['lucide-react'],
  },
});
