-- Intercept log (guestbook of the lost). See docs/SPEC.md F8.
CREATE TABLE IF NOT EXISTS intercepts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  path       TEXT,              -- only if it matches ^[a-z0-9/_-]{1,40}$, query dropped; else NULL
  preset     INTEGER NOT NULL,  -- index into PRESETS (i18n.js)
  slot       TEXT,              -- free text, <= 40 chars, moderated
  lang       TEXT NOT NULL DEFAULT 'en',
  created_at INTEGER NOT NULL,
  ip_hash    TEXT NOT NULL,     -- sha256(ip + daily salt), for rate limit only
  hidden     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_intercepts_created ON intercepts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_intercepts_iphash ON intercepts(ip_hash, created_at);
