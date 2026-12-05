import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icon.svg',
        'apple-touch-icon.png',
        'assets/img_home_hero_1796398257813.jpg',
        'assets/img_pharma_banner.jpg',
        'assets/pharma_icon.jpg',
        'assets/fonts/space_grotesk.ttf',
        'assets/fonts/plus_jakarta_sans.ttf',
        'assets/fonts/jetbrains_mono.ttf',
      ],
      manifest: {
        id: '/',
        name: 'PharmaSim — Simulador Interativo de Farmacologia',
        short_name: 'PharmaSim',
        description:
          'Simulador interativo de farmacologia com corpo humano virtual PK (15 órgãos), 30 alvos celulares animados, hepatócito bioquímico e tabela comparativa.',
        theme_color: '#0a1c30',
        background_color: '#0a1c30',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        lang: 'pt-BR',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,woff,woff2,ttf}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: /^\/api\/.*/i,
            handler: 'NetworkOnly',
          },
        ],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  server: {
    hmr: false,
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
});
