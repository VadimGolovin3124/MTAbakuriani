CREATE TABLE IF NOT EXISTS beta_login_attempts (account TEXT NOT NULL, created INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_beta_login_attempts ON beta_login_attempts(account, created);
