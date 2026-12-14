-- Requests for an editing account, submitted from /request-access by family members who
-- were sent the site link. The row is the record; the email to the keeper is only a
-- notification, so a request is never lost if the mail provider is down or unconfigured.
-- Requests are reviewed in /admin, where approving one creates the account.
CREATE TABLE access_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  relation TEXT NOT NULL,                    -- how they connect to the family, in their words
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','dismissed')),
  ip_hash TEXT,                              -- SHA-256 of the client IP, for rate limiting only
  emailed INTEGER NOT NULL DEFAULT 0,        -- whether the notification email was accepted
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX access_requests_status ON access_requests(status, created_at DESC);
CREATE INDEX access_requests_ip ON access_requests(ip_hash, created_at);
