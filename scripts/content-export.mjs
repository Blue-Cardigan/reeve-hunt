import fs from 'node:fs';
import path from 'node:path';
import { stringify } from 'yaml';
import { runtimeSchemas, COLLECTIONS } from '../src/lib/schemas.ts';
import { root, wrangler, DB_NAME } from './lib.mjs';

/**
 * D1 `content` table → markdown files under content-snapshot/<collection>/<slug>.md, for
 * reading, grepping and drafting changes offline. The folder is gitignored: production D1 is
 * the master copy of the content, and this is a working copy, not a second source of truth.
 * Edit a file here and send it back with `npm run content:put`.
 *
 * Validates on the way out, which catches anything a future editor bug let through.
 *
 * Needs Node ≥23.6 (type-stripping imports the .ts schema module directly); on 22.x run
 * with --experimental-strip-types.
 *
 * Usage: node scripts/content-export.mjs [--local]   (default: --remote)
 */

const mode = process.argv[2] === '--local' ? '--local' : '--remote';
const out = path.join(root, 'content-snapshot');

const stdout = wrangler(
  ['d1', 'execute', DB_NAME, mode, '--json', '--command',
   'SELECT collection, slug, frontmatter, body FROM content ORDER BY collection, slug'],
  { capture: true }
);
const rows = JSON.parse(stdout)[0].results;

fs.rmSync(out, { recursive: true, force: true });
for (const c of COLLECTIONS) fs.mkdirSync(path.join(out, c), { recursive: true });

for (const row of rows) {
  const data = runtimeSchemas[row.collection].parse(JSON.parse(row.frontmatter));
  const md = `---\n${stringify(data)}---\n\n${row.body.replace(/\n*$/, '\n')}`;
  fs.writeFileSync(path.join(out, row.collection, `${row.slug}.md`), md);
}

console.log(`exported ${rows.length} entries → ${out}`);
