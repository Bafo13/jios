-- ============================================================
-- SPRINT 10: REPORTS & TEMPLATES
-- ============================================================

CREATE TYPE report_status AS ENUM ('draft', 'submitted');
CREATE TYPE template_type AS ENUM ('task', 'snag', 'material', 'checklist');

-- ============================================================
-- TEMPLATES
-- ============================================================

CREATE TABLE templates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          UUID NOT NULL,
  created_by      UUID NOT NULL REFERENCES users(id),
  name            TEXT NOT NULL,
  type            template_type NOT NULL,
  content         JSONB NOT NULL DEFAULT '{}',
  is_public       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY templates_read ON templates FOR SELECT
  USING (org_id = (SELECT org_id FROM users WHERE id = auth.uid()) AND (is_public = true OR created_by = auth.uid()));

CREATE POLICY templates_insert ON templates FOR INSERT
  WITH CHECK (org_id = (SELECT org_id FROM users WHERE id = auth.uid()));

CREATE POLICY templates_update ON templates FOR UPDATE
  USING (org_id = (SELECT org_id FROM users WHERE id = auth.uid()) AND created_by = auth.uid());

CREATE POLICY templates_delete ON templates FOR DELETE
  USING (org_id = (SELECT org_id FROM users WHERE id = auth.uid()) AND created_by = auth.uid());

-- ============================================================
-- DAILY REPORTS
-- ============================================================

CREATE TABLE reports (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id            UUID NOT NULL,
  project_id        UUID NOT NULL REFERENCES projects(id),
  submitted_by      UUID NOT NULL REFERENCES users(id),
  report_date       DATE NOT NULL,
  status            report_status NOT NULL DEFAULT 'draft',
  voice_summary_url TEXT,
  compiled_data     JSONB NOT NULL DEFAULT '{}', -- Snapshots of tasks, attendance, materials, snags
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, report_date, submitted_by)
);

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY reports_read ON reports FOR SELECT
  USING (org_id = (SELECT org_id FROM users WHERE id = auth.uid()));

CREATE POLICY reports_insert ON reports FOR INSERT
  WITH CHECK (org_id = (SELECT org_id FROM users WHERE id = auth.uid()));

CREATE POLICY reports_update ON reports FOR UPDATE
  USING (org_id = (SELECT org_id FROM users WHERE id = auth.uid()) AND (submitted_by = auth.uid() OR EXISTS (
    SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'director'
  )));

-- Triggers for updated_at
CREATE TRIGGER update_templates_modtime
BEFORE UPDATE ON templates
FOR EACH ROW EXECUTE FUNCTION update_modified_column();

CREATE TRIGGER update_reports_modtime
BEFORE UPDATE ON reports
FOR EACH ROW EXECUTE FUNCTION update_modified_column();

-- Add to Realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE templates;
ALTER PUBLICATION supabase_realtime ADD TABLE reports;
