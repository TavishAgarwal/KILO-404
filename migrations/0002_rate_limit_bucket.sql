-- One guestbook post per hashed IP per minute, enforced by the database itself (blaze C9).
-- A plain "SELECT then INSERT" lets parallel requests all pass the SELECT; a UNIQUE index can't race.
ALTER TABLE intercepts ADD COLUMN minute INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS idx_intercepts_ip_minute ON intercepts(ip_hash, minute);
