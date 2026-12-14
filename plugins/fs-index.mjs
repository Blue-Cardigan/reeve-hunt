import fs from 'node:fs';
import path from 'node:path';

/**
 * Filesystem index providers for the remark plugins — Node-only, imported solely by
 * astro.config.mjs for the build-time rendering of the git snapshot. At request time the
 * same plugins receive an index built from D1 instead (src/lib/content.ts).
 */

const COLLECTIONS = ['people', 'things', 'places'];

/** @returns {Map<string, string>} slug → url */
export function buildFsIndex(contentDir) {
  const index = new Map();
  for (const collection of COLLECTIONS) {
    const dir = path.join(contentDir, collection);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.md')) continue;
      index.set(file.replace(/\.md$/, ''), `/${collection}/${file.replace(/\.md$/, '')}`);
    }
  }
  return index;
}

/** @returns {Set<string>} source slugs */
export function fsSourceSlugs(sourcesDir) {
  if (!fs.existsSync(sourcesDir)) return new Set();
  return new Set(
    fs.readdirSync(sourcesDir).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, ''))
  );
}
