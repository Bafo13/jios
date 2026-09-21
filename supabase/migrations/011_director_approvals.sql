-- ============================================================
-- JIOS Phase 1 — Migration 011: Director Approvals
-- Unified approval table for Variations, Material Requests, Set Outs
-- ============================================================

-- ENUMS
CREATE TYPE approval_type AS ENUM ('variation', 'material', 'set_out');
CREATE TYPE approval_status AS ENUM ('pending', 'approved', 'rejected');

-- APPROVALS TABLE
CREATE TABLE approvals (
  id                UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id            UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id        UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  type              approval_type NOT NULL,
  status            approval_status NOT NULL DEFAULT 'pending',
  title             VARCHAR(255) NOT NULL,
  description       TEXT,
  cost_amount       NUMERIC(12,2),           -- Variations only
  photos            TEXT[] NOT NULL DEFAULT '{}',
  stock_context     JSONB DEFAULT '{}',      -- Material requests: current stock snapshot
  requested_by      UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  approved_by       UUID REFERENCES profiles(id) ON DELETE SET NULL,
  approved_at       TIMESTAMPTZ,
  rejection_reason  TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- INDEXES
CREATE INDEX idx_approvals_org ON approvals(org_id);
CREATE INDEX idx_approvals_project ON approvals(project_id);
CREATE INDEX idx_approvals_status ON approvals(status);
CREATE INDEX idx_approvals_type ON approvals(type);

-- TRIGGER
CREATE TRIGGER set_updated_at_approvals 
  BEFORE UPDATE ON approvals 
  FOR EACH ROW EXECUTE FUNCTION update_modified_column();

-- RLS
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;

-- Directors can view all approvals in their org
CREATE POLICY "Directors can view all approvals in their org"
  ON approvals FOR SELECT
  USING (
    org_id = (SELECT org_id FROM profiles WHERE id = auth.uid())
  );

-- Directors can approve/reject
CREATE POLICY "Directors can approve or reject approvals"
  ON approvals FOR UPDATE
  USING (
    org_id = (SELECT org_id FROM profiles WHERE id = auth.uid()) AND
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'director'
  );

-- Supervisors and factory staff can create approval requests
CREATE POLICY "Staff can request approvals for their projects"
  ON approvals FOR INSERT
  WITH CHECK (
    org_id = (SELECT org_id FROM profiles WHERE id = auth.uid()) AND
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('supervisor', 'factory')
  );
