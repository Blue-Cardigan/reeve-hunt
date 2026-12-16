import fs from 'node:fs';
import path from 'node:path';
import { wrangler, MEDIA_BUCKET, contentType } from './lib.mjs';

/**
 * Upload record scans, PDFs or photographs to the R2 media bucket. The site serves the
 * object `sources/dodman/bap-ann.jpg` at /sources/dodman/bap-ann.jpg, and likewise for
 * `portraits/…` (src/lib/media.ts); nothing else in the bucket is public.
 *
 *   npm run media:put -- ~/scans/bap-ann.jpg sources/dodman/bap-ann.jpg   one file → that key
 *   npm run media:put -- ~/scans/dodman sources/dodman                    a folder → under that prefix
 *
 * Crop a record image to the entry before uploading. The bucket is served publicly, so the
 * same rule as before applies: record images only, no correspondence.
 */

const [src, dest] = process.argv.slice(2);
if (!src || !dest || !/^(sources|portraits)(\/|$)/.test(dest)) {
  console.error('usage: npm run media:put -- <file-or-folder> <sources/…|portraits/…>');
  process.exit(1);
}

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

const jobs = fs.statSync(src).isDirectory()
  ? [...walk(src)].map((f) => [f, `${dest.replace(/\/$/, '')}/${path.relative(src, f).split(path.sep).join('/')}`])
  : [[src, dest]];

for (const [file, key] of jobs) {
  wrangler([
    'r2', 'object', 'put', `${MEDIA_BUCKET}/${key}`,
    '--file', file, '--content-type', contentType(file), '--remote',
  ], { capture: true });
  console.log(`✓ /${key}`);
}
console.log(`uploaded ${jobs.length} file(s) to ${MEDIA_BUCKET}`);
