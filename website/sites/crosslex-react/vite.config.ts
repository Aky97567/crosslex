import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { VitePWA } from 'vite-plugin-pwa';

const base = process.env.VITE_BASE ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'icons/*.png'],
      manifest: {
        name: 'Crosslex',
        short_name: 'Crosslex',
        description: 'German vocabulary trainer',
        theme_color: '#007bff',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icons/icon-72x72.png', sizes: '72x72', type: 'image/png' },
          { src: 'icons/icon-96x96.png', sizes: '96x96', type: 'image/png' },
          {
            src: 'icons/icon-128x128.png',
            sizes: '128x128',
            type: 'image/png',
          },
          {
            src: 'icons/icon-144x144.png',
            sizes: '144x144',
            type: 'image/png',
          },
          {
            src: 'icons/icon-152x152.png',
            sizes: '152x152',
            type: 'image/png',
          },
          {
            src: 'icons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-384x384.png',
            sizes: '384x384',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg}'],
        cleanupOutdatedCaches: true,
        // Storybook is copied into dist/storybook AFTER this build, so it is
        // absent from the precache manifest — but the generated service
        // worker still registers a catch-all NavigationRoute bound to the
        // SPA's index.html at scope '/'. Without this denylist, a visitor
        // who already has the worker installed navigates to /storybook and
        // is served the app shell instead. It works for first-time visitors
        // and for curl (neither goes through a worker), which is what makes
        // it easy to miss. Any future non-SPA path under this domain needs
        // adding here too.
        // Every non-SPA path served from this domain has to be listed
        // here, or the service worker answers its navigation with the app
        // shell. /storybook was the first; privacy.html is the second.
        navigateFallbackDenylist: [/^\/storybook\//, /^\/privacy\.html$/],
      },
    }),
  ],
  resolve: {
    alias: {
      '@whitelotus/common-crosslex-view': path.resolve(
        import.meta.dirname,
        '../../common/crosslex/view/src',
      ),
      '@whitelotus/front-entities': path.resolve(
        import.meta.dirname,
        '../../frontend/entities/src',
      ),
      '@whitelotus/front-features': path.resolve(
        import.meta.dirname,
        '../../frontend/features/src',
      ),
      '@whitelotus/front-pages-react': path.resolve(
        import.meta.dirname,
        '../../frontend/pages-react/src',
      ),
      '@whitelotus/front-shared': path.resolve(
        import.meta.dirname,
        '../../frontend/shared/src',
      ),
      '@whitelotus/front-widgets': path.resolve(
        import.meta.dirname,
        '../../frontend/widgets/src',
      ),
      '@whitelotus/mock-test': path.resolve(
        import.meta.dirname,
        '../../mock/data/src',
      ),
    },
  },
});
