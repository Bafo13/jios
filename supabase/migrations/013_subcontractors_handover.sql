-- ============================================================
-- SPRINT 12: SUBCONTRACTORS, HANDOVER, LEAVE, WARRANTIES
-- ============================================================

-- ── Enums ────────────────────────────────────────────────────

CREATE TYPE leave_type AS ENUM ('annual', 'sick', 'family', 'unpaid', 'other');
CREATE TYPE leave_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE handover_status AS ENUM ('draft', 'in_review', 'signed', 'complete');
CREATE TYPE warranty_status AS ENUM ('active', 'claimed', 'expired', 'void');

-- ── Subcontractors ────────────────────────────────────────────

CREATE TABLE subcontractors (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id                  UUID NOT NULL,
  company_name            TEXT NOT NULL,
  contact_name            TEXT,
  contact_phone           TEXT,
  contact_email           TEXT,
  cidb_number             TEXT,
  cidb_grade              TEXT,
  cidb_expiry_date        DATE,
  compliance_docs         JSONB DEFAULT '[]', -- [{name, url, expiry_date}]
  is_active               BOOLEAN NOT NULL DEFAULT true,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Link subcontractors to projects
CREATE TABLE project_subcontractors (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID NOT NULL REFERENCES projects(id),
  subcontractor_id  UUID NOT NULL REFERENCES subcontractors(id),
  scope             TEXT,
  start_date        DATE,
  end_date          DATE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, subcontractor_id)
);

-- ── Leave Requests ────────────────────────────────────────────

CREATE TABLE leave_requests (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          UUID NOT NULL,
  requested_by    UUID NOT NULL REFERENCES users(id),
  type            leave_type NOT NULL,
  start_date      DATE NOT NULL,
  end_date        DATE NOT NULL,
  reason          TEXT,
  status          leave_status NOT NULL DEFAULT 'pending',
  reviewed_by     UUID REFERENCES users(id),
  reviewed_at     TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Project Handover ──────────────────────────────────────────

CREATE TABLE project_handovers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES projects(id) UNIQUE,
  org_id          UUID NOT NULL,
  status          handover_status NOT NULL DEFAULT 'draft',
  step_data       JSONB NOT NULL DEFAULT '{}', -- Stores all 6 step answers
  signed_by       UUID REFERENCES users(id),
  signed_at       TIMESTAMPTZ,
  client_name     TEXT,
  client_signature_url TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Warranties ────────────────────────────────────────────────

CREATE TABLE warranties (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES projects(id),
  org_id          UUID NOT NULL,
  title           TEXT NOT NULL,
  description     TEXT,
  provider        TEXT, -- e.g., manufacturer or subcontractor
  start_date      DATE NOT NULL,
  expiry_date     DATE NOT NULL,
  status          warranty_status NOT NULL DEFAULT 'active',
  document_url    TEXT,
  claim_notes     TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── RLS ───────────────────────────────────────────────────────

ALTER TABLE subcontractors ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_subcontractors ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_handovers ENABLE ROW LEVEL SECURITY;
ALTER TABLE warranties ENABLE ROW LEVEL SECURITY;

-- Subcontractors: org members can read, directors can write
CREATE POLICY sub_read ON subcontractors FOR SELECT
  USING (org_id = (SELECT org_id FROM users WHERE id = auth.uid()));
CREATE POLICY sub_write ON subcontractors FOR ALL
  USING (org_id = (SELECT org_id FROM users WHERE id = auth.uid()) AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'director'
  ));

-- Leave requests: staff can create their own, directors can read all
CREATE POLICY leave_read ON leave_requests FOR SELECT
  USING (org_id = (SELECT org_id FROM users WHERE id = auth.uid()));
CREATE POLICY leave_insert ON leave_requests FOR INSERT
  WITH CHECK (org_id = (SELECT org_id FROM users WHERE id = auth.uid()) AND requested_by = auth.uid());
CREATE POLICY leave_update ON leave_requests FOR UPDATE
  USING (org_id = (SELECT org_id FROM users WHERE id = auth.uid()));

-- Handover: all org members can read, directors can write
CREATE POLICY handover_read ON project_handovers FOR SELECT
  USING (org_id = (SELECT org_id FROM users WHERE id = auth.uid()));
CREATE POLICY handover_write ON project_handovers FOR ALL
  USING (org_id = (SELECT org_id FROM users WHERE id = auth.uid()) AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'director'
  ));

-- Warranties: all org can read
CREATE POLICY warranty_read ON warranties FOR SELECT
  USING (org_id = (SELECT org_id FROM users WHERE id = auth.uid()));
CREATE POLICY warranty_write ON warranties FOR ALL
  USING (org_id = (SELECT org_id FROM users WHERE id = auth.uid()) AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'director'
  ));

-- ── Triggers ─────────────────────────────────────────────────

CREATE TRIGGER update_subcontractors_modtime BEFORE UPDATE ON subcontractors FOR EACH ROW EXECUTE FUNCTION update_modified_column();
CREATE TRIGGER update_leave_modtime BEFORE UPDATE ON leave_requests FOR EACH ROW EXECUTE FUNCTION update_modified_column();
CREATE TRIGGER update_handover_modtime BEFORE UPDATE ON project_handovers FOR EACH ROW EXECUTE FUNCTION update_modified_column();
CREATE TRIGGER update_warranty_modtime BEFORE UPDATE ON warranties FOR EACH ROW EXECUTE FUNCTION update_modified_column();

-- ── Realtime ─────────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE leave_requests;
