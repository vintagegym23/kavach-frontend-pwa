import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        sw: 'src/sw.ts'
      },
      output: {
        entryFileNames: asset =>
          asset.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js'
      }
    }
  },
  server: {
    host: true, // listen on all addresses
    hmr: {
      protocol: 'ws',
      host: 'localhost',
    },
  }
});
