-- ============================================================
-- SPRINT 13: NOTIFICATIONS FULL IMPLEMENTATION
-- ============================================================

-- ── Tables ────────────────────────────────────────────────────

CREATE TABLE user_devices (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  push_token      TEXT NOT NULL,
  platform        TEXT NOT NULL, -- 'ios', 'android', 'web'
  last_active_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, push_token)
);

CREATE TABLE notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          UUID NOT NULL,
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  level           INTEGER NOT NULL CHECK (level IN (1, 2, 3, 4)),
  event_type      TEXT NOT NULL, -- e.g., 'task_assigned', 'quality_hold'
  title           TEXT NOT NULL,
  body            TEXT NOT NULL,
  data            JSONB DEFAULT '{}', -- Payload data (e.g. project_id, task_id)
  is_read         BOOLEAN NOT NULL DEFAULT false,
  acknowledged_at TIMESTAMPTZ,
  escalated_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Indexes ───────────────────────────────────────────────────

CREATE INDEX idx_user_devices_user ON user_devices(user_id);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id) WHERE is_read = false;
CREATE INDEX idx_notifications_unacknowledged ON notifications(level) WHERE level IN (3, 4) AND acknowledged_at IS NULL;

-- ── RLS ───────────────────────────────────────────────────────

ALTER TABLE user_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Users can manage their own devices
CREATE POLICY ud_select ON user_devices FOR SELECT
  USING (user_id = auth.uid());
CREATE POLICY ud_insert ON user_devices FOR INSERT
  WITH CHECK (user_id = auth.uid());
CREATE POLICY ud_update ON user_devices FOR UPDATE
  USING (user_id = auth.uid());
CREATE POLICY ud_delete ON user_devices FOR DELETE
  USING (user_id = auth.uid());

-- Users can view and update their own notifications
CREATE POLICY notif_select ON notifications FOR SELECT
  USING (user_id = auth.uid() AND org_id = (SELECT org_id FROM users WHERE id = auth.uid()));
CREATE POLICY notif_update ON notifications FOR UPDATE
  USING (user_id = auth.uid() AND org_id = (SELECT org_id FROM users WHERE id = auth.uid()));

-- System / Functions will insert notifications using service_role bypass.

-- ── Triggers ──────────────────────────────────────────────────

-- When an L3 or L4 notification is acknowledged, mark it read as well
CREATE OR REPLACE FUNCTION handle_notification_ack()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.acknowledged_at IS NOT NULL AND OLD.acknowledged_at IS NULL THEN
    NEW.is_read = true;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_notification_ack
  BEFORE UPDATE ON notifications
  FOR EACH ROW
  EXECUTE FUNCTION handle_notification_ack();

-- ── Realtime ─────────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
