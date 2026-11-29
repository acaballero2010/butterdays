import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    port: 3000,
    open: false
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      input: {
        hub: resolve(__dirname, 'index.html'),
        butterdays: resolve(__dirname, 'butterdays.html'),
        niginigi: resolve(__dirname, 'niginigi.html'),
        ramen: resolve(__dirname, 'ramen.html')
      },
      output: {
        manualChunks: {
          'firebase-vendor': ['firebase/app', 'firebase/auth', 'firebase/firestore']
        }
      }
    }
  }
});
