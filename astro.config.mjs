import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { unified } from '@astrojs/markdown-remark';
import casePageRoutes from './scripts/case-page-routes.mjs';
import wikiBuildAssets from './scripts/wiki-build-assets.mjs';

const redirects = {
  '/data-analysis': '/writing/data-analysis/',
  '/data-analysis/crime-and-heat': '/writing/data-analysis/crime-and-heat/',
  '/archive': '/all/',
  // Keep the empty photography gallery dormant without breaking old links.
  '/photography': '/all/',
  '/work/horizonos': '/work/horizon/',
  '/work/icloud-media-archive': '/work/organizing-icloud-media/',
  '/work/personal-archive': '/work/organizing-icloud-media/',
};

export default defineConfig({
  site: 'https://boomerrawlings.com',
  trailingSlash: 'always',
  vite: {
    build: {
      // Keep executable scripts external: the site's strict CSP permits only 'self'.
      // Preserve Vite's default inlining behavior for fonts, styles, and other assets.
      assetsInlineLimit: (filePath) => /\.js$/i.test(filePath) ? false : undefined,
      rolldownOptions: {
        output: {
          codeSplitting: {
            // The portal and lazy atlas share Three. Keep it independent so
            // changing the intro does not invalidate the atlas import graph.
            groups: [
              { name: 'three-vendor', test: /node_modules[\\/]three[\\/]/ },
              // Study models reuse the intro anatomy without importing the
              // page entry module back into their lazy rendering chunk.
              { name: 'portal-brain-data', test: /src[\\/]data[\\/]brain[\\/]portal-brain\.json$/ },
            ],
          },
        },
      },
    },
  },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [[rehypeKatex, {strict: 'error', trust: false}]],
    }),
  },
  redirects,
  integrations: [
    casePageRoutes(redirects, { '/ice/': '/ICE/', '/cassiopeia/': '/Cassiopeia/' }),
    wikiBuildAssets(),
    sitemap({
      filter: (page) =>
        !page.startsWith('https://boomerrawlings.com/0311/') &&
        page !== 'https://boomerrawlings.com/photography/' &&
        page !== 'https://boomerrawlings.com/aristotter/' &&
        page !== 'https://boomerrawlings.com/deckle/' &&
        page !== 'https://boomerrawlings.com/swc/' &&
        page !== 'https://boomerrawlings.com/chem/' &&
        !page.startsWith('https://boomerrawlings.com/psyc/') &&
        !page.startsWith('https://boomerrawlings.com/brain/') &&
        !page.startsWith('https://boomerrawlings.com/ead/') &&
        !page.startsWith('https://boomerrawlings.com/subs/') &&
        !page.startsWith('https://boomerrawlings.com/wiki/') &&
        !page.startsWith('https://boomerrawlings.com/BoomerKarma/') &&
        page !== 'https://boomerrawlings.com/writing/data-analysis/sex-and-the-moon/' &&
        !page.toLowerCase().startsWith('https://boomerrawlings.com/ice/') &&
        !page.toLowerCase().startsWith('https://boomerrawlings.com/ice2/') &&
        !page.startsWith('https://boomerrawlings.com/cbs8/') &&
        !page.toLowerCase().startsWith('https://boomerrawlings.com/cassiopeia/'),
    }),
  ],
});
