import { defineConfig } from 'vitest/config';

// Shared Vitest config, mirroring jest.config.base.js's role: every
// package's own vitest.config.ts extends this via mergeConfig.
//
// coverage.include is the reason this migration exists — Vitest reports a
// 0%-filled coverage entry for every file matching `include`, even in a
// package with zero test files, unlike Jest (which never initializes
// coverage collection at all when no test file matches testMatch).
export const baseConfig = defineConfig({
  test: {
    passWithNoTests: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.d.ts',
        'src/**/*.test.{ts,tsx}',
        'src/**/*.spec.ts',
        'src/**/*.e2e-spec.ts',
        'src/**/*.stories.tsx',
        'src/generated/**',
      ],
      reporter: ['text', 'lcov'],
    },
  },
});
