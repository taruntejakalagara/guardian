-- ═══════════════════════════════════════════════════════════════════════════
-- 016_wearable_connections.sql — OAuth token storage for wearable providers
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS wearable_connections (
  connection_id  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  provider       VARCHAR(20) NOT NULL CHECK (provider IN ('healthkit', 'whoop')),
  access_token   TEXT,
  refresh_token  TEXT,
  expires_at     TIMESTAMPTZ,
  device_name    VARCHAR(100),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, provider)
);

CREATE INDEX IF NOT EXISTS idx_wearable_conn_user ON wearable_connections (user_id);
