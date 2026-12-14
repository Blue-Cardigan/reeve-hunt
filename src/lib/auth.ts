/**
 * Passwords and sessions, on WebCrypto and D1.
 *
 * Hashing is PBKDF2-HMAC-SHA-256 at 100,000 iterations — the Workers runtime hard-caps
 * PBKDF2 there, so this is the maximum, not a compromise. scripts/hash-password.mjs uses
 * the identical derivation under Node for bootstrapping the first admin.
 *
 * Sessions are a D1 table, deliberately not KV: D1 is strongly consistent, so logout,
 * deactivation and password resets bite on the very next request. The cookie carries a
 * random token; the table stores only its SHA-256.
 */

const ITERATIONS = 100_000;
export const SESSION_COOKIE = 'session';
export const SESSION_TTL_S = 30 * 24 * 60 * 60; // 30 days, sliding

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function fromB64url(s: string): Uint8Array {
  const b = atob(s.replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    key,
    256
  );
  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const dk = await derive(password, salt, ITERATIONS);
  return `pbkdf2-sha256$${ITERATIONS}$${b64url(salt)}$${b64url(dk)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iter, saltB64, dkB64] = stored.split('$');
  if (scheme !== 'pbkdf2-sha256') return false;
  const expected = fromB64url(dkB64);
  const actual = await derive(password, fromB64url(saltB64), Number(iter));
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}

/** 12 chars of base64url randomness — typed once, then replaced at first login. */
export function generateTempPassword(): string {
  return b64url(crypto.getRandomValues(new Uint8Array(9)));
}

async function sha256hex(s: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface SessionUser {
  id: number;
  email: string;
  isAdmin: boolean;
  mustChangePassword: boolean;
}

export async function createSession(db: D1Database, userId: number): Promise<string> {
  const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
  await db
    .prepare(
      "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', ?))"
    )
    .bind(await sha256hex(token), userId, `+${SESSION_TTL_S} seconds`)
    .run();
  return token;
}

export async function getSessionUser(db: D1Database, token: string): Promise<SessionUser | null> {
  const hash = await sha256hex(token);
  const row = await db
    .prepare(
      `SELECT u.id, u.email, u.is_admin, u.must_change_password, s.token_hash, s.created_at, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now') AND u.is_active = 1`
    )
    .bind(hash)
    .first<any>();
  if (!row) return null;

  // Sliding renewal: past half-life, push the expiry out again. Fire-and-forget.
  const halfLife = new Date(Date.now() + (SESSION_TTL_S / 2) * 1000);
  if (new Date(row.expires_at + 'Z') < halfLife) {
    await db
      .prepare("UPDATE sessions SET expires_at = datetime('now', ?) WHERE token_hash = ?")
      .bind(`+${SESSION_TTL_S} seconds`, hash)
      .run();
  }

  return {
    id: row.id,
    email: row.email,
    isAdmin: !!row.is_admin,
    mustChangePassword: !!row.must_change_password,
  };
}

export async function destroySession(db: D1Database, token: string): Promise<void> {
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256hex(token)).run();
}

export async function destroyUserSessions(db: D1Database, userId: number): Promise<void> {
  await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId).run();
}

/** Housekeeping, called opportunistically on login. */
export async function pruneExpiredSessions(db: D1Database): Promise<void> {
  await db.prepare("DELETE FROM sessions WHERE expires_at <= datetime('now')").run();
}

export const SESSION_COOKIE_OPTS = {
  path: '/',
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  maxAge: SESSION_TTL_S,
} as const;
