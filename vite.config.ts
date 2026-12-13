import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/postcss';
import path from 'node:path';

const local = {
  host: '127.0.0.1',
  port: 5185,
  strictPort: true,
  proxy: { '/api': { target: 'http://127.0.0.1:8795' } },
  headers: {
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Content-Security-Policy': "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
  },
};

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/MTAbakuriani/' : '/',
  plugins: [react(), Boolean(process.env.GITHUB_ACTIONS) && {
    name: 'pages-security',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace('<head>', `<head>
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'none'; object-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; frame-src 'self'; form-action 'none'; connect-src 'self'">`);
    },
  }],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, '.') } },
  css: { postcss: { plugins: [tailwindcss()] } },
  server: local,
  preview: local,
});
