import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';

const devSslEnabled = process.env.VITE_DEV_SSL !== 'false';

export default defineConfig({
  plugins: [
    react(),
    ...(devSslEnabled ? [basicSsl()] : []),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,wasm,png,svg,ico}'],
        navigateFallback: '/index.html',
        navigateFallbackAllowlist: [/^(?!\/(api|uploads))/],
        runtimeCaching: [{
          urlPattern: ({url}) => url.pathname.startsWith('/uploads/'),
          handler: 'CacheFirst',
          options: {
            cacheName: 'uploads',
            expiration: { maxEntries: 200 },
          },
        }],
      },
      manifest: {
        name: 'LabLab',
        short_name: 'LabLab',
        start_url: '/',
        description: 'Acampamento — tecnologia · agroecologia · cultura hacker',
        theme_color: '#3D2E1F',
        background_color: '#F8F5F0',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      shared: path.resolve(__dirname, '../shared'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    https: devSslEnabled,
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
    },
  },
});
