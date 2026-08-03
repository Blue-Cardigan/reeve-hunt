// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkWiki from './plugins/remark-wiki.mjs';
import remarkCite from './plugins/remark-cite.mjs';

/**
 * Astro 7 ships Sätteri as the default Markdown processor, which does not take remark
 * plugins. This record needs them — the wiki cross-references and the two-stage citations
 * are both remark transforms — so it opts back into the unified processor explicitly.
 */
export default defineConfig({
  site: 'https://reeve.family',
  markdown: {
    processor: unified({
      gfm: true,
      smartypants: true,
      remarkPlugins: [remarkWiki, remarkCite],
    }),
  },
  build: { inlineStylesheets: 'auto' },
});
