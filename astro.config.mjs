// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import { unified } from '@astrojs/markdown-remark';
import remarkWiki from './plugins/remark-wiki.mjs';
import remarkCite from './plugins/remark-cite.mjs';
import remarkRecord from './plugins/remark-record.mjs';
import { buildFsIndex, fsSourceSlugs } from './plugins/fs-index.mjs';

/**
 * Astro 7 ships Sätteri as the default Markdown processor, which does not take remark
 * plugins. This record needs them — the wiki cross-references and the two-stage citations
 * are both remark transforms — so it opts back into the unified processor explicitly.
 *
 * This `markdown.processor` applies only to build-time rendering of the git-snapshot
 * markdown files. The public pages render from D1 at request time and construct the same
 * unified pipeline themselves in src/lib/render.ts, with the slug index drawn from D1
 * instead of the filesystem.
 */
export default defineConfig({
  site: 'https://reeve.family',
  output: 'server',
  adapter: cloudflare({
    // Portraits are resolved through a build-time asset manifest (src/lib/assets.ts) and
    // rendered as plain <img>. If responsive variants are ever wanted, switch to
    // 'cloudflare-binding' (uses the account's Images binding, free tier 5k transforms/mo).
    imageService: 'passthrough',
  }),
  security: { checkOrigin: true },
  markdown: {
    processor: unified({
      gfm: true,
      smartypants: true,
      remarkPlugins: [
        remarkRecord,
        [remarkWiki, { index: buildFsIndex('src/content') }],
        [remarkCite, { known: fsSourceSlugs('src/content/sources') }],
      ],
    }),
  },
  build: { inlineStylesheets: 'auto' },
});
