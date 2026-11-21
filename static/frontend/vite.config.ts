import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './', // Crucial for Forge Custom UI iframe asset resolution
  build: {
    target: 'es2020',
    outDir: 'dist',
    assetsDir: 'assets',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        // Keep stable framework/vendor code in its own chunk so app-code
        // changes don't invalidate it from the cache.
        manualChunks: id => {
          if (id.includes('node_modules/react-dom')) return 'vendor-react-dom';
          if (id.includes('node_modules/react')) return 'vendor-react';
          if (id.includes('node_modules/@forge')) return 'vendor-forge';
          if (id.includes('node_modules/lucide-react')) return 'vendor-lucide';
        }
      }
    }
  },
  server: {
    port: 5173
  }
});
