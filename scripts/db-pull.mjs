import fs from 'node:fs';
import path from 'node:path';
import { root, wrangler, DB_NAME } from './lib.mjs';

/**
 * Copy the live `content` table into the local D1 database, for development. Content is not
 * in the repository: production D1 is the master copy, and this is how a checkout gets
 * something to render. Accounts, sessions and drafts stay in production.
 *
 * Usage: npm run db:pull
 */

wrangler(['d1', 'migrations', 'apply', DB_NAME, '--local']);

const tmp = path.join(root, '.wrangler', 'content-pull.sql');
fs.mkdirSync(path.dirname(tmp), { recursive: true });
wrangler(['d1', 'export', DB_NAME, '--remote', '--table', 'content', '--no-schema', '--output', tmp]);

const dump = fs.readFileSync(tmp, 'utf8');
fs.writeFileSync(tmp, 'DELETE FROM content;\n' + dump);
wrangler(['d1', 'execute', DB_NAME, '--local', '--file', tmp, '-y']);
fs.unlinkSync(tmp);
console.log('local content table now matches production');
