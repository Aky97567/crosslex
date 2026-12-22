import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { VitePWA } from 'vite-plugin-pwa';

const base = process.env.VITE_BASE ?? '/';

// Cloudflare Web Analytics. Injected only when the token is set, so local dev
// and any preview build send no beacon at all and stay free of third-party
// requests — the token is supplied by CI, not committed. If it is unset the
// plugin contributes nothing, which is why this is a conditional injection
// rather than a `%VITE_%` placeholder in index.html: an unsubstituted
// placeholder would ship a script tag with a broken token.
//
// Chosen over a self-hosted or paid tool because it is free with no usage cap,
// sets no cookie and writes nothing to the device (so it triggers no TDDDG
// § 25 consent requirement), and above all because the exit cost is one line —
// see docs/analytics.md.
const cfBeaconToken = process.env.VITE_CF_BEACON_TOKEN;

const cloudflareWebAnalytics = () => ({
  name: 'cloudflare-web-analytics',
  transformIndexHtml: () =>
    cfBeaconToken
      ? [
          {
            tag: 'script',
            attrs: {
              // `type="module"`, not `defer`, because that is the form
              // Cloudflare's own dashboard snippet currently hands out.
              // Modules are deferred by default, so the loading behaviour is
              // the same — but the beacon is served as a module, and matching
              // the vendor's documented tag is safer than relying on it
              // staying classic-script compatible.
              type: 'module',
              src: 'https://static.cloudflareinsights.com/beacon.min.js',
              'data-cf-beacon': JSON.stringify({ token: cfBeaconToken }),
            },
            injectTo: 'body' as const,
          },
        ]
      : [],
});

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    cloudflareWebAnalytics(),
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
        // shell. /storybook was the first; privacy.html the second;
        // impressum.html the third.
        navigateFallbackDenylist: [
          /^\/storybook\//,
          /^\/privacy\.html$/,
          /^\/impressum\.html$/,
        ],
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
