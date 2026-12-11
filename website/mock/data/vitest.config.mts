import { defineConfig, mergeConfig } from 'vitest/config';

import { baseConfig } from '../../vitest.config.base.mjs';

export default mergeConfig(
  baseConfig,
  defineConfig({
    test: {
      environment: 'node',
      coverage: {
        // This whole package is data, not logic: 439 word records under
        // learnPage/, a barrel, and Storybook fixtures. None of it is
        // executable in a way a test could cover, but at 496 statements it
        // was 19% of the repo's entire denominator sitting permanently at
        // 0% — diluting the headline figure with files no test will ever
        // run. Appends to baseConfig's excludes rather than replacing them.
        exclude: ['src/**'],
      },
    },
  }),
);
