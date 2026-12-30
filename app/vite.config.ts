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
        name: 'CAD Lab',
        short_name: 'CAD Lab',
        description: 'Draw and measure 2D designs for digital fabrication with CAD Lab.',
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
        runtimeCaching: [{ urlPattern: ({ request }) => request.mode === 'navigate', handler: 'NetworkFirst', options: { cacheName: 'cad-lab-pages' } }],
      },
    }),
  ],
  server: { port: 3000 },
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
})
