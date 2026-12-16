// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

/**
 * Content is not in this repository. Pages render from the D1 `content` table at request
 * time through the unified pipeline in src/lib/render.ts (wiki links, citations, record
 * images); scans and photographs are served from R2 (src/lib/media.ts). The repo holds code
 * only, so there is no build-time markdown to configure here.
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
  build: { inlineStylesheets: 'auto' },
});
