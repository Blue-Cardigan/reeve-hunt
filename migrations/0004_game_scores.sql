-- Scores from the minigames on person pages. No accounts: a player types a name when they
-- save a score, and the name is stored as typed (trimmed and length-capped). The ip_hash is
-- only for rate limiting, the same way access_requests uses it.
CREATE TABLE game_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game TEXT NOT NULL,                         -- a key of GAMES in src/data/games.ts
  name TEXT NOT NULL,
  score INTEGER NOT NULL,
  ip_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX game_scores_board ON game_scores(game, score);
CREATE INDEX game_scores_ip ON game_scores(ip_hash, created_at);
