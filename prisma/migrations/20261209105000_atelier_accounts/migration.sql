CREATE TABLE IF NOT EXISTS atelier_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  name text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('member','admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS atelier_admin_invites (
  digest text PRIMARY KEY,
  email text NOT NULL CHECK (email = lower(email)),
  expires_at timestamptz NOT NULL,
  used_at timestamptz
);
CREATE TABLE IF NOT EXISTS atelier_sessions (
  digest text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES atelier_users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS atelier_sessions_user_expiry ON atelier_sessions (user_id,expires_at);
CREATE TABLE IF NOT EXISTS atelier_account_limits (
  scope text NOT NULL,
  bucket bigint NOT NULL,
  hits integer NOT NULL,
  PRIMARY KEY (scope,bucket)
);
CREATE INDEX IF NOT EXISTS atelier_account_limits_bucket ON atelier_account_limits (bucket);
CREATE TABLE IF NOT EXISTS atelier_account_daily (
  user_id uuid NOT NULL REFERENCES atelier_users(id) ON DELETE CASCADE,
  day date NOT NULL,
  visited boolean NOT NULL DEFAULT false,
  made_offer boolean NOT NULL DEFAULT false,
  PRIMARY KEY (user_id,day)
);
CREATE INDEX IF NOT EXISTS atelier_account_daily_day ON atelier_account_daily (day);
