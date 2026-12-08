import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/postcss';
import path from 'node:path';

const local = {
  host: '127.0.0.1',
  port: 5185,
  strictPort: true,
  proxy: { '/api': { target: 'http://127.0.0.1:8795' } },
  headers: { 'X-Robots-Tag': 'noindex, nofollow' },
};

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/MTAbakuriani/' : '/',
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, '.') } },
  css: { postcss: { plugins: [tailwindcss()] } },
  server: local,
  preview: local,
});
