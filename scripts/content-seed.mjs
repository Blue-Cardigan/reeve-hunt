import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { runtimeSchemas, COLLECTIONS } from '../src/lib/schemas.ts';

/**
 * Markdown files → D1 `content` table. Validates every entry with the shared schemas (the
 * same refine rules that gate the build and the editor gate the seed) and applies the
 * result via `wrangler d1 execute`, so one code path serves --local and --remote.
 *
 * Needs Node ≥23.6 (type-stripping imports the .ts schema module directly); on 22.x run
 * with --experimental-strip-types.
 *
 * Usage: node scripts/content-seed.mjs --local | --remote
 */

const mode = process.argv[2];
if (!['--local', '--remote'].includes(mode)) {
  console.error('usage: node scripts/content-seed.mjs --local | --remote');
  process.exit(1);
}

const root = new URL('..', import.meta.url).pathname;
const sql = (s) => `'${String(s).replaceAll("'", "''")}'`;

const statements = [];
let count = 0;

for (const collection of COLLECTIONS) {
  const dir = path.join(root, 'src/content', collection);
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
    const slug = file.replace(/\.md$/, '');
    const raw = fs.readFileSync(path.join(dir, file), 'utf8');
    const { frontmatter, content } = parseFrontmatter(raw);

    const parsed = runtimeSchemas[collection].safeParse(frontmatter);
    if (!parsed.success) {
      console.error(`✘ ${collection}/${slug} failed validation:`);
      console.error(parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n'));
      process.exit(1);
    }

    // Stored frontmatter is the validated, default-filled shape — deterministic for
    // json_extract queries and for the export round-trip.
    statements.push(
      `INSERT INTO content (collection, slug, frontmatter, body, updated_by) VALUES (` +
        `${sql(collection)}, ${sql(slug)}, ${sql(JSON.stringify(parsed.data))}, ` +
        `${sql(content.replace(/^\n+/, ''))}, 'seed') ` +
        `ON CONFLICT(collection, slug) DO UPDATE SET frontmatter=excluded.frontmatter, ` +
        `body=excluded.body, updated_by='seed';`
    );
    count++;
  }
}

const seedFile = path.join(root, 'scripts/.seed.sql');
fs.writeFileSync(seedFile, statements.join('\n') + '\n');
console.log(`validated ${count} entries → ${seedFile}`);

const res = spawnSync(
  'npx',
  ['wrangler', 'd1', 'execute', 'reeve-family-tree', mode, '--file', seedFile, '-y'],
  { cwd: root, stdio: 'inherit' }
);
process.exit(res.status ?? 1);
