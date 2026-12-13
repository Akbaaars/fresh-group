import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type ProxyOptions } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const root = fileURLToPath(new URL('.', import.meta.url));
const apiProxyTarget = (
  process.env.VITE_API_URL ??
  'https://freshgroup-gkh0dmbxh3ewehhh.indonesiacentral-01.azurewebsites.net'
)
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/v1$/i, '');

const apiProxy: Record<string, string | ProxyOptions> = {
  '/v1': {
    target: apiProxyTarget,
    changeOrigin: true,
    secure: true,
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.removeHeader('origin');
      });
    },
  },
};

export default defineConfig({
  root,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'icon-512.png', 'images/logo-fresh.jpg'],
      manifest: {
        name: 'Fresh Group',
        short_name: 'Fresh Group',
        description:
          'Belanja kebutuhan harian lebih hemat dari cabang Jambi, Palembang, dan Tangerang.',
        theme_color: '#2E7D1E',
        background_color: '#FAFAF9',
        display: 'standalone',
        lang: 'id',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/favicon.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0',
    port: Number(process.env.PORT || 3000),
    allowedHosts: true,
    hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
    proxy: apiProxy,
  },
  preview: {
    host: '0.0.0.0',
    port: Number(process.env.PORT || 3000),
    allowedHosts: true,
    proxy: apiProxy,
  },
});
