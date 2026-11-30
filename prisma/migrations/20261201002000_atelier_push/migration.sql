CREATE TABLE IF NOT EXISTS atelier_push_subscriptions (
 id text PRIMARY KEY, endpoint text NOT NULL, p256dh text NOT NULL, auth_key text NOT NULL,
 follows jsonb NOT NULL DEFAULT '[]'::jsonb, language text NOT NULL DEFAULT 'ar',
 enabled boolean NOT NULL DEFAULT true, last_notice_id bigint NOT NULL DEFAULT 0,
 next_attempt_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS atelier_push_pending ON atelier_push_subscriptions(next_attempt_at,last_notice_id) WHERE enabled;
