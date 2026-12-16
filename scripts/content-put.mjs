import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { runtimeSchemas, COLLECTIONS } from '../src/lib/schemas.ts';
import { root, wrangler, sql, stamp, DB_NAME } from './lib.mjs';

/**
 * Write specific markdown entries into D1, the master copy of the content. Each file's
 * collection is its parent folder and its slug its filename (people/john-reeve.md), the
 * layout `npm run content:export` writes. Every entry is validated with the shared schemas
 * first, and nothing is written if any fails.
 *
 * Against production, the rows about to change are saved to backups/ first, so a bad put
 * can be undone by hand. There is deliberately no "load everything" mode: the old seed,
 * which reloaded the whole site from repo files on deploy, is what overwrote edits made in
 * the browser editor.
 *
 * Needs Node ≥23.6 (or 22.x with --experimental-strip-types).
 *
 * Usage: npm run content:put -- [--local] content-snapshot/people/john-reeve.md [more.md …]
 */

const args = process.argv.slice(2);
const mode = args.includes('--local') ? '--local' : '--remote';
const files = args.filter((a) => !a.startsWith('--'));
if (!files.length) {
  console.error('usage: npm run content:put -- [--local] <collection>/<slug>.md …');
  process.exit(1);
}

const entries = files.map((file) => {
  const collection = path.basename(path.dirname(path.resolve(file)));
  const slug = path.basename(file).replace(/\.md$/, '');
  if (!COLLECTIONS.includes(collection)) {
    throw new Error(`${file}: parent folder must be one of ${COLLECTIONS.join(', ')}`);
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) throw new Error(`${file}: bad slug "${slug}"`);
  const { frontmatter, content } = parseFrontmatter(fs.readFileSync(file, 'utf8'));
  const parsed = runtimeSchemas[collection].safeParse(frontmatter);
  if (!parsed.success) {
    console.error(`✘ ${collection}/${slug} failed validation:`);
    console.error(parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n'));
    process.exit(1);
  }
  return { collection, slug, data: parsed.data, body: content.replace(/^\n+/, '') };
});

if (mode === '--remote') {
  const where = entries.map((e) => `(collection=${sql(e.collection)} AND slug=${sql(e.slug)})`).join(' OR ');
  const before = JSON.parse(
    wrangler(['d1', 'execute', DB_NAME, '--remote', '--json', '--command', `SELECT * FROM content WHERE ${where}`], { capture: true })
  )[0].results;
  fs.mkdirSync(path.join(root, 'backups'), { recursive: true });
  const backup = path.join(root, 'backups', `content-put-${stamp()}.json`);
  fs.writeFileSync(backup, JSON.stringify(before, null, 2));
  console.log(`saved the ${before.length} existing row(s) → ${backup}`);
}

const statements = entries.map(
  (e) =>
    `INSERT INTO content (collection, slug, frontmatter, body, updated_by) VALUES (` +
    `${sql(e.collection)}, ${sql(e.slug)}, ${sql(JSON.stringify(e.data))}, ${sql(e.body)}, 'cli') ` +
    `ON CONFLICT(collection, slug) DO UPDATE SET frontmatter=excluded.frontmatter, ` +
    `body=excluded.body, updated_by='cli', updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now');`
);
const tmp = path.join(root, '.wrangler', `content-put-${stamp()}.sql`);
fs.mkdirSync(path.dirname(tmp), { recursive: true });
fs.writeFileSync(tmp, statements.join('\n') + '\n');
wrangler(['d1', 'execute', DB_NAME, mode, '--file', tmp, '-y']);
fs.unlinkSync(tmp);
console.log(`wrote ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'} to ${mode.slice(2)} D1`);
