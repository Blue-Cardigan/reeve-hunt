import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { stringify } from 'yaml';
import { runtimeSchemas, COLLECTIONS } from '../src/lib/schemas.ts';

/**
 * D1 `content` table → markdown files under src/content/ — the git-tracked snapshot that
 * makes the database recoverable and content diffs reviewable. Validates on the way out,
 * which catches anything a future editor bug let through.
 *
 * The first export after seeding produces cosmetic YAML diffs (quoting style, key order);
 * commit that once and diffs are meaningful thereafter.
 *
 * Usage: node scripts/content-export.mjs [--local]   (default: --remote)
 */

const mode = process.argv[2] === '--local' ? '--local' : '--remote';
const root = new URL('..', import.meta.url).pathname;

const res = spawnSync(
  'npx',
  [
    'wrangler', 'd1', 'execute', 'reeve-family-tree', mode, '--json',
    '--command', 'SELECT collection, slug, frontmatter, body FROM content ORDER BY collection, slug',
  ],
  { cwd: root, encoding: 'utf8' }
);
if (res.status !== 0) {
  console.error(res.stderr || res.stdout);
  process.exit(res.status ?? 1);
}

const rows = JSON.parse(res.stdout)[0].results;
const seen = new Map(COLLECTIONS.map((c) => [c, new Set()]));

for (const row of rows) {
  const data = runtimeSchemas[row.collection].parse(JSON.parse(row.frontmatter));
  const md = `---\n${stringify(data)}---\n\n${row.body.replace(/\n*$/, '\n')}`;
  fs.writeFileSync(path.join(root, 'src/content', row.collection, `${row.slug}.md`), md);
  seen.get(row.collection).add(`${row.slug}.md`);
}

// Entries deleted from D1 disappear from the snapshot too.
let removed = 0;
for (const collection of COLLECTIONS) {
  const dir = path.join(root, 'src/content', collection);
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    if (!seen.get(collection).has(file)) {
      fs.unlinkSync(path.join(dir, file));
      removed++;
    }
  }
}

console.log(`exported ${rows.length} entries${removed ? `, removed ${removed} stale files` : ''}`);
