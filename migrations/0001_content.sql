-- The runtime source of truth for every entry the site renders. The markdown files under
-- src/content/ are downstream snapshots of this table, refreshed by `npm run content:export`.
CREATE TABLE content (
  collection  TEXT NOT NULL CHECK (collection IN ('people','things','places','sources')),
  slug        TEXT NOT NULL,
  frontmatter TEXT NOT NULL,              -- JSON, validated by the shared Zod schemas before every write
  body        TEXT NOT NULL DEFAULT '',   -- markdown, no frontmatter block
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_by  TEXT,
  PRIMARY KEY (collection, slug)
);

CREATE TABLE content_versions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  collection  TEXT NOT NULL,
  slug        TEXT NOT NULL,
  frontmatter TEXT NOT NULL,
  body        TEXT NOT NULL,
  saved_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  saved_by    TEXT
);
CREATE INDEX idx_content_versions ON content_versions (collection, slug, saved_at DESC);

-- History is guaranteed at the database layer, not left to editor code.
CREATE TRIGGER content_snapshot_on_update
AFTER UPDATE OF frontmatter, body ON content
BEGIN
  INSERT INTO content_versions (collection, slug, frontmatter, body, saved_by)
  VALUES (OLD.collection, OLD.slug, OLD.frontmatter, OLD.body, OLD.updated_by);
END;
