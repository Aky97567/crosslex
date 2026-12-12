import { defineConfig, mergeConfig } from 'vitest/config';

import { baseConfig } from '../../vitest.config.base.mjs';
import viteConfig from './vite.config.ts';

// This package is the deployed SPA, so its tests run against the real app
// config — plugins (react, PWA) and the @whitelotus/* resolve aliases —
// rather than a parallel Vitest-only setup that could drift from it.
export default mergeConfig(
  viteConfig,
  mergeConfig(
    baseConfig,
    defineConfig({
      test: {
        environment: 'jsdom',
      },
    }),
  ),
);
