import { defineConfig, mergeConfig } from 'vitest/config';
import swc from 'unplugin-swc';

import { baseConfig } from '../../../vitest.config.base.mjs';

// NestJS DI resolves providers from the metadata `emitDecoratorMetadata`
// writes, which Vite's own transform does not emit. unplugin-swc runs the
// real swc transform and reads this package's tsconfig
// (experimentalDecorators + emitDecoratorMetadata), so @Injectable classes
// still carry their constructor parameter types at runtime.
const swcPlugin = swc.vite({ module: { type: 'es6' } });

// Two projects, not one config — same split, and for the same reason, as
// the jest.config.js this replaces: unit specs mock Prisma entirely and
// must never need Postgres or env vars, so only the e2e project loads
// vitest-e2e-setup.ts (which requires TEST_DATABASE_URL and repoints
// DATABASE_URL at the test schema).
export default mergeConfig(
  baseConfig,
  defineConfig({
    test: {
      projects: [
        {
          plugins: [swcPlugin],
          test: {
            name: 'unit',
            environment: 'node',
            include: ['src/**/*.spec.ts'],
          },
        },
        {
          plugins: [swcPlugin],
          test: {
            name: 'e2e',
            environment: 'node',
            include: ['test/**/*.e2e-spec.ts'],
            setupFiles: ['./test/vitest-e2e-setup.ts'],
          },
        },
      ],
    },
  }),
);
