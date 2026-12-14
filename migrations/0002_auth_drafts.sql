-- Accounts are admin-provisioned: a row is created with a generated temporary password and
-- must_change_password set; the first login forces a change. There is no self-registration
-- and no email flow — a forgotten password means an admin issues a new temporary one.
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,               -- pbkdf2-sha256$<iterations>$<b64url salt>$<b64url dk>
  must_change_password INTEGER NOT NULL DEFAULT 1,
  is_admin INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,      -- deactivation, not deletion: drafts keep their author
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- The cookie holds a random token; the table stores only its SHA-256, so a database leak
-- does not hand out live sessions. D1 is strongly consistent — logout, deactivation and
-- password resets take effect on the next request.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

-- A draft is a full proposed state of one entry (frontmatter + body), visible to every
-- signed-in user. Promotion copies it into `content` (the trigger in 0001 snapshots the
-- previous public state) and marks it promoted. base_updated_at remembers what the public
-- entry looked like when drafting started, for staleness warnings.
CREATE TABLE drafts (
  id TEXT PRIMARY KEY,                       -- crypto.randomUUID()
  collection TEXT NOT NULL CHECK (collection IN ('people','things','places','sources')),
  slug TEXT NOT NULL,
  frontmatter TEXT NOT NULL,                 -- JSON; may be invalid WIP until promotion
  body TEXT NOT NULL,
  author_id INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','promoted','discarded')),
  is_new INTEGER NOT NULL DEFAULT 0,
  base_updated_at TEXT,                      -- content.updated_at when seeded; NULL for new entries
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX drafts_status ON drafts(status, updated_at DESC);
