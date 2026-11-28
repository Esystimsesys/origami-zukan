import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages のプロジェクトページは https://<user>.github.io/origami-zukan/ に配信される
const base = process.env.GITHUB_PAGES === 'true' ? '/origami-zukan/' : '/'

export default defineConfig({
  base,
  server: {
    allowedHosts: ['mini1223.tail81f690.ts.net', 'mba1223.tail81f690.ts.net'],
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs'],
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'おりがみずかん',
        short_name: 'おりがみずかん',
        description: 'おりがみの つくりかたを さがして、つくった きろくと しゃしんを のこせる ずかん。',
        lang: 'ja',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fffdf8',
        theme_color: '#fffdf8',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // 画面遷移はすべてクライアント側で行うので、オフラインでは index.html を返す
        navigateFallback: `${base}index.html`,
        runtimeCaching: [
          {
            // 作品の写真は元サイトのものを表示する。一度見たものは端末に残す
            urlPattern: /^https:\/\/(www\.origami-club\.com|origaminojikan\.com|i\.ytimg\.com)\/.*\.(?:jpg|jpeg|png|gif|webp)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'work-images',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 2500, maxAgeSeconds: 60 * 60 * 24 * 60 },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
})
