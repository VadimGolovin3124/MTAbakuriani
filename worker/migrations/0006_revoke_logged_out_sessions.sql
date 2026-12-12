CREATE TABLE IF NOT EXISTS auth_session_revocations (
  uid TEXT PRIMARY KEY NOT NULL,
  revoked_auth_time INTEGER NOT NULL,
  revoked_at TEXT NOT NULL
);
