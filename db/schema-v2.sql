-- 都一处 Duyichu — account system, migration v2
-- Adds: privacy-consent record (PIPL), email-verified flag, and a short-lived
-- codes table for email verification + password reset.

ALTER TABLE users ADD COLUMN consent_at    INTEGER;   -- ms epoch of privacy consent
ALTER TABLE users ADD COLUMN consent_ver   TEXT;      -- policy version consented to
ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS email_codes (
  id         TEXT PRIMARY KEY,
  email      TEXT NOT NULL,
  code_hash  TEXT NOT NULL,        -- SHA-256 of the 6-digit code
  purpose    TEXT NOT NULL,        -- 'verify' | 'reset'
  expires_at INTEGER NOT NULL,
  attempts   INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_codes_email ON email_codes(email, purpose);
