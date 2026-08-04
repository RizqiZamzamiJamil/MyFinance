// Konfigurasi development server dan build production untuk frontend React.
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      // Teruskan request /api ke backend .NET yang berjalan di port 5107 saat development.
      '/api': 'http://127.0.0.1:5107',
    },
  },
});
