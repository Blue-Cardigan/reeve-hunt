import { spawnSync } from 'node:child_process';

/** Shared helpers for the content, database and media scripts. */

export const root = new URL('..', import.meta.url).pathname;
export const DB_NAME = 'reeve-family-tree';
export const MEDIA_BUCKET = 'reeve-family-tree-media';
export const BACKUP_BUCKET = 'reeve-family-tree-backups';

export function wrangler(args, { capture = false } = {}) {
  const res = spawnSync('npx', ['wrangler', ...args], {
    cwd: root,
    encoding: 'utf8',
    stdio: capture ? ['inherit', 'pipe', 'pipe'] : 'inherit',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (res.status !== 0) {
    if (capture) console.error(res.stderr || res.stdout);
    throw new Error(`wrangler ${args.slice(0, 3).join(' ')} failed (exit ${res.status})`);
  }
  return res.stdout;
}

export const sql = (s) => `'${String(s).replaceAll("'", "''")}'`;

export const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');

const TYPES = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
  avif: 'image/avif', svg: 'image/svg+xml', pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  sql: 'application/sql', txt: 'text/plain; charset=utf-8', md: 'text/markdown; charset=utf-8',
};
export const contentType = (file) =>
  TYPES[file.split('.').pop().toLowerCase()] ?? 'application/octet-stream';
