-- 都一处 Duyichu — account system (Cloudflare D1)
-- Passwords are stored ONLY as a PBKDF2-SHA256 hash + per-user random salt.
-- The plaintext password is never stored.

CREATE TABLE IF NOT EXISTS users (
  id          TEXT PRIMARY KEY,           -- uuid
  email       TEXT UNIQUE NOT NULL,       -- lower-cased
  first_name  TEXT,
  last_name   TEXT,
  phone       TEXT,
  pw_salt     TEXT NOT NULL,              -- hex
  pw_hash     TEXT NOT NULL,              -- hex (PBKDF2-SHA256)
  pw_iter     INTEGER NOT NULL,           -- iteration count (lets us raise it later)
  news        INTEGER NOT NULL DEFAULT 0, -- marketing consent (0/1)
  created_at  INTEGER NOT NULL            -- ms epoch
);

CREATE TABLE IF NOT EXISTS sessions (
  id          TEXT PRIMARY KEY,           -- opaque random token (also the cookie value)
  user_id     TEXT NOT NULL,
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user    ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
