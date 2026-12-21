import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'dedupe-pwa-manifest',
        apply: 'build',
        transformIndexHtml(html: string) {
          return html.replace(/^\s*<link rel="manifest" href="\/manifest\.webmanifest"\s*\/>\s*\r?\n?/m, '');
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        manifestFilename: 'manifest.webmanifest',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'sw-share-target.js'
        ],
        manifest: {
          id: '/',
          name: 'BlurBubble - Privacy Shield & Opt-Out Signal Manager',
          short_name: 'BlurBubble',
          description:
            'Interactive universal privacy-protection and opt-out signal manager. Protect your face, devices, valuables, art, and intellectual property from unwanted AI recordings and smart camera scans.',
          theme_color: '#020617',
          background_color: '#020617',
          display: 'standalone',
          orientation: 'any',
          scope: '/',
          start_url: '/',
          categories: ['privacy', 'utilities', 'security'],
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable'
            }
          ],
          shortcuts: [
            {
              name: 'Safe-Zone Kit',
              short_name: 'Safe Zone',
              description: 'Configure venue protection & doorway QR placards',
              url: '/?tab=safe_zone'
            },
            {
              name: 'Privacy Policy',
              short_name: 'Privacy',
              description: 'Read BlurBubble zero-PII privacy policy',
              url: '/privacy.html'
            }
          ],
          share_target: {
            action: '/share-target',
            method: 'POST',
            enctype: 'multipart/form-data',
            params: {
              files: [
                {
                  name: 'images',
                  accept: ['image/*', '.png', '.jpg', '.jpeg', '.webp']
                }
              ]
            }
          }
        },
        workbox: {
          importScripts: ['/sw-share-target.js'],
          maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          globIgnores: [
            '**/*jspdf*',
            '**/*html2canvas*',
            '**/*purify*',
            '**/*vendor-charts*',
            '**/*vendor-maps*',
            'models/vision/**'
          ],
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
              handler: 'NetworkOnly'
            },
            {
              urlPattern: ({ url }) =>
                url.pathname.startsWith('/assets/') &&
                /(jspdf|html2canvas|purify|vendor-charts|vendor-maps)/.test(url.pathname),
              handler: 'CacheFirst',
              options: {
                cacheName: 'lazy-heavy-assets',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 30 * 24 * 60 * 60
                }
              }
            }
          ]
        },
        devOptions: {
          enabled: false
        }
      })
    ],
    define: {
      'process.env.GOOGLE_MAPS_PLATFORM_KEY': JSON.stringify(process.env.GOOGLE_MAPS_PLATFORM_KEY || '')
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) {
              return 'vendor-react';
            }
            if (/[\\/]node_modules[\\/](motion|framer-motion)[\\/]/.test(id)) {
              return 'vendor-motion';
            }
            if (/[\\/]node_modules[\\/]lucide-react[\\/]/.test(id)) {
              return 'vendor-icons';
            }
            if (/[\\/]node_modules[\\/](recharts|victory-vendor)[\\/]/.test(id)) {
              return 'vendor-charts';
            }
            if (/[\\/]node_modules[\\/]@vis\.gl[\\/]react-google-maps[\\/]/.test(id)) {
              return 'vendor-maps';
            }
            if (/[\\/]node_modules[\\/](qrcode|jsqr)[\\/]/.test(id)) {
              return 'vendor-qr';
            }
            if (/[\\/]node_modules[\\/](mp4-muxer|webm-muxer)[\\/]/.test(id)) {
              return 'vendor-muxers';
            }
            if (/[\\/]node_modules[\\/]@mediapipe[\\/]tasks-vision[\\/]/.test(id)) {
              return 'vendor-mediapipe';
            }
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
