import crypto from 'node:crypto';

/**
 * Bootstrap helper for the first admin account (and manual resets). Generates a temporary
 * password, derives the same pbkdf2-sha256$100000$… hash the Worker uses, and prints a
 * ready-made `wrangler d1 execute` command. Never touches the network itself.
 *
 * Usage:
 *   node scripts/hash-password.mjs [email]          # generates a temp password
 *   node scripts/hash-password.mjs [email] [pw]     # hashes a password you supply
 */

const ITERATIONS = 100_000;
const b64url = (buf) => Buffer.from(buf).toString('base64url');

const email = process.argv[2] ?? 'jethro.reeve@gmail.com';
const password = process.argv[3] ?? b64url(crypto.randomBytes(9));

const salt = crypto.randomBytes(16);
const dk = await crypto.subtle.deriveBits(
  { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS },
  await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']),
  256
);
const hash = `pbkdf2-sha256$${ITERATIONS}$${b64url(salt)}$${b64url(Buffer.from(dk))}`;

console.log(`email:          ${email}`);
console.log(`temp password:  ${password}   (share out-of-band; first login forces a change)`);
console.log();
// The hash contains `$` separators; escape them so the double-quoted shell command
// survives variable expansion intact.
const shellHash = hash.replaceAll('$', '\\$');
console.log('local:');
console.log(
  `  npx wrangler d1 execute reeve-family-tree --local --command "INSERT INTO users (email, password_hash, must_change_password, is_admin) VALUES ('${email}', '${shellHash}', 1, 1)"`
);
console.log('remote: same command with --remote');
