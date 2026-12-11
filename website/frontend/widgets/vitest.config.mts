import { defineConfig, mergeConfig } from 'vitest/config';

import { baseConfig } from '../../vitest.config.base.mjs';

export default mergeConfig(
  baseConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      coverage: {
        // changelog.ts is a data record, not logic: a build-ID constant and
        // the CHANGELOG object the AlphaAnnouncement widget reads. There is
        // nothing in it to cover, and the release rule requires editing it
        // on every feature branch — so left in, it reports as an uncovered
        // changed line on every single PR. Appends to baseConfig's excludes
        // rather than replacing them.
        exclude: ['src/Crosslex/AlphaAnnouncement/changelog.ts'],
      },
    },
  }),
);
