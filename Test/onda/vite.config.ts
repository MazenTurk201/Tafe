import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // لو الباك على بورت تاني وعايز تتفادى CORS في الديف:
  // 1) خلّي VITE_API_URL=/api في .env
  // 2) فك الكومنت اللي تحت وغيّر الـ target
  // server: {
  //   proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: true } },
  // },
});
