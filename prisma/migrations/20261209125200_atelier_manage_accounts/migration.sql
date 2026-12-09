ALTER TABLE atelier_users ADD COLUMN IF NOT EXISTS disabled_at timestamptz;
ALTER TABLE atelier_users ADD COLUMN IF NOT EXISTS last_login_at timestamptz;
ALTER TABLE atelier_users ADD COLUMN IF NOT EXISTS session_epoch integer NOT NULL DEFAULT 0;
ALTER TABLE atelier_sessions ADD COLUMN IF NOT EXISTS epoch integer NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS atelier_password_links (
  user_id uuid PRIMARY KEY REFERENCES atelier_users(id) ON DELETE CASCADE,
  digest text UNIQUE NOT NULL,
  epoch integer NOT NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz
);
CREATE TABLE IF NOT EXISTS atelier_account_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid NOT NULL REFERENCES atelier_users(id),
  target_id uuid NOT NULL REFERENCES atelier_users(id),
  action text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS atelier_account_audit_target_at ON atelier_account_audit(target_id,at DESC,id DESC);
