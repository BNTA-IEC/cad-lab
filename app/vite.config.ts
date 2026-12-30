import path from 'path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { inspectAttr } from 'kimi-plugin-inspect-react'

export default defineConfig({
  base: './',
  plugins: [
    inspectAttr(), react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['bnta-tree.png', 'pwa-192.png', 'pwa-512.png'],
      manifest: {
        name: 'LineLab — K12 Vector Studio',
        short_name: 'LineLab',
        description: 'Draw, measure, and make precise vector designs for digital fabrication.',
        theme_color: '#d9533f',
        background_color: '#f7f3ed',
        display: 'standalone',
        start_url: './',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [{ urlPattern: ({ request }) => request.mode === 'navigate', handler: 'NetworkFirst', options: { cacheName: 'linelab-pages' } }],
      },
    }),
  ],
  server: { port: 3000 },
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
})
