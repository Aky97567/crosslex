/** @type {import('prettier').Config} */
module.exports = {
  // Prettier 3 dropped plugin auto-discovery, so this list is what actually
  // loads the Tailwind class sorter. Without it the dependency is inert no
  // matter which version is installed.
  plugins: ['prettier-plugin-tailwindcss'],
  // Tailwind v4 is CSS-first, so the sorter reads the theme from the
  // stylesheet rather than a JS config — `tailwindConfig` is the v3 option and
  // does nothing here. Relative to this file.
  tailwindStylesheet: './config/tailwind/theme.css',
  arrowParens: 'avoid',
  printWidth: 80,
  semi: true,
  singleQuote: true,
  trailingComma: 'all',
  overrides: [
    {
      files: ['*.gql', '*.graphql'],
      options: {
        parser: 'graphql',
      },
    },
    {
      files: ['*.js', '*.jsx'],
      options: {
        parser: 'babel',
      },
    },
    {
      files: '*.json',
      options: {
        parser: 'json',
      },
    },
    {
      files: '*.md',
      options: {
        parser: 'markdown',
        printWidth: 60,
        useTabs: false,
        tabWidth: 2,
      },
    },
    {
      files: '*.mdx',
      options: {
        parser: 'mdx',
        printWidth: 60,
        useTabs: false,
        tabWidth: 2,
      },
    },
    {
      files: ['*.ts', '*.tsx'],
      options: {
        parser: 'typescript',
      },
    },
    {
      files: ['*.stories.ts', '*.stories.tsx'],
      options: {
        parser: 'typescript',
        useTabs: false,
      },
    },
    {
      files: ['*.yml', '*.yaml'],
      options: {
        parser: 'yaml',
        useTabs: false,
      },
    },
  ],
};
