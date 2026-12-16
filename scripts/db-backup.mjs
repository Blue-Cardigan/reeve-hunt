import fs from 'node:fs';
import path from 'node:path';
import { root, wrangler, DB_NAME, BACKUP_BUCKET, stamp } from './lib.mjs';

/**
 * Full SQL dump of the live D1 database (schema and every table), written to backups/
 * (gitignored) and copied to the private R2 bucket reeve-family-tree-backups under d1/.
 * Run it before any change to production. D1's own Time Travel also keeps 30 days of
 * point-in-time restores (`wrangler d1 time-travel restore`), so this is the long-term copy.
 *
 * Usage: npm run db:backup
 */

const dir = path.join(root, 'backups');
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, `d1-${stamp()}.sql`);

wrangler(['d1', 'export', DB_NAME, '--remote', '--output', file]);
const bytes = fs.statSync(file).size;
if (bytes < 1000) throw new Error(`backup looks empty (${bytes} bytes): ${file}`);

const key = `d1/${path.basename(file)}`;
wrangler([
  'r2', 'object', 'put', `${BACKUP_BUCKET}/${key}`,
  '--file', file, '--content-type', 'application/sql', '--remote',
]);
console.log(`backed up ${bytes} bytes → ${file} and r2://${BACKUP_BUCKET}/${key}`);
