import type { StorybookConfig } from '@storybook/react-vite';
import tailwindcss from '@tailwindcss/vite';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Storybook 10 loads this config as pure ESM, where neither __dirname nor
// require exists. Both are reconstructed from import.meta.url rather than
// the paths being hardcoded, so the aliases below keep working from
// wherever the config is loaded.
const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

const config: StorybookConfig = {
  stories: ['../../../frontend/*/src/**/*.stories.@(js|jsx|ts|tsx|mdx)'],
  staticDirs: [resolve(here, '../../crosslex-react/public')],

  // Storybook 9 absorbed controls, actions, interactions, viewport,
  // backgrounds, toolbars, measure, outline and highlight into core, so the
  // old addon-essentials/-controls/-interactions packages are gone. Docs did
  // NOT move into core: without addon-docs the autodocs tag is accepted but
  // produces no docs entries, which silently costs one page per component.
  addons: [
    getAbsolutePath('@storybook/addon-links'),
    getAbsolutePath('@storybook/addon-docs'),
  ],

  framework: {
    name: getAbsolutePath('@storybook/react-vite') as never,
    options: {},
  },

  core: {
    disableTelemetry: true,
  },

  // docs.autodocs was removed in Storybook 8. The replacement is the
  // 'autodocs' tag, applied globally in preview.tsx.

  async viteFinal(config) {
    const { mergeConfig } = await import('vite');
    return mergeConfig(config, {
      plugins: [tailwindcss()],
      resolve: {
        alias: {
          '@whitelotus/common-crosslex-view': resolve(
            here,
            '../../../common/crosslex/view/src',
          ),
          '@whitelotus/config-tailwindcss': resolve(
            here,
            '../../../config/tailwind',
          ),
          '@whitelotus/front-entities': resolve(
            here,
            '../../../frontend/entities/src',
          ),
          '@whitelotus/front-features': resolve(
            here,
            '../../../frontend/features/src',
          ),
          '@whitelotus/front-pages-react': resolve(
            here,
            '../../../frontend/pages-react/src',
          ),
          '@whitelotus/front-shared': resolve(
            here,
            '../../../frontend/shared/src',
          ),
          '@whitelotus/front-widgets': resolve(
            here,
            '../../../frontend/widgets/src',
          ),
          '@whitelotus/mock-test': resolve(here, '../../../mock/data/src'),
        },
      },
    });
  },
};

function getAbsolutePath(value: string): string {
  return dirname(require.resolve(join(value, 'package.json')));
}

export default config;
