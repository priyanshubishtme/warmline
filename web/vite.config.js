import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The API is proxied in dev and preview so the front end always talks to /api.
// In production set VITE_API_BASE to the API Gateway URL (see README).
const API_TARGET = process.env.API_TARGET || 'http://localhost:4000';
const proxy = { '/api': { target: API_TARGET, changeOrigin: true } };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true, proxy },
  preview: { port: 4173, strictPort: true, proxy },
  build: { outDir: 'dist', sourcemap: false }
});
