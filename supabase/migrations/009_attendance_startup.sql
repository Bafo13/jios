-- ==============================================================================
-- Migration: 009_attendance_startup (idempotent retry)
-- Description: Tables for Attendance, Site Inductions, Toolbox Talks, and Daily Startup
-- Using IF NOT EXISTS everywhere so re-runs are safe.
-- ==============================================================================

-- 1. Custom Types (safe to retry)
DO $$ BEGIN
  CREATE TYPE clock_in_method AS ENUM ('gps', 'qr_code', 'manual');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Tables

-- Attendance Logs
CREATE TABLE IF NOT EXISTS attendance_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    clock_in_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    clock_out_time TIMESTAMPTZ,
    clock_in_method clock_in_method NOT NULL DEFAULT 'gps',
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Site Inductions
CREATE TABLE IF NOT EXISTS site_inductions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    signature_url TEXT,
    UNIQUE(project_id, user_id)
);

-- Toolbox Talks
CREATE TABLE IF NOT EXISTS toolbox_talks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    topic TEXT NOT NULL,
    content TEXT NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Toolbox Talk Acknowledgements
CREATE TABLE IF NOT EXISTS toolbox_talk_acknowledgements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    toolbox_talk_id UUID NOT NULL REFERENCES toolbox_talks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(toolbox_talk_id, user_id)
);

-- Daily Startup Logs
CREATE TABLE IF NOT EXISTS daily_startup_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    attendance_id UUID REFERENCES attendance_logs(id),
    ppe_confirmed BOOLEAN NOT NULL DEFAULT false,
    fit_for_work BOOLEAN NOT NULL DEFAULT false,
    induction_id UUID REFERENCES site_inductions(id),
    toolbox_talk_id UUID REFERENCES toolbox_talks(id),
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(project_id, user_id, date)
);

-- 3. Row Level Security (RLS)

ALTER TABLE attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_inductions ENABLE ROW LEVEL SECURITY;
ALTER TABLE toolbox_talks ENABLE ROW LEVEL SECURITY;
ALTER TABLE toolbox_talk_acknowledgements ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_startup_logs ENABLE ROW LEVEL SECURITY;

-- Attendance Logs Policies
DO $$ BEGIN
  CREATE POLICY "Users can view org attendance" ON attendance_logs
      FOR SELECT USING (org_id IN (
          SELECT org_id FROM users WHERE id = auth.uid()
      ));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own attendance" ON attendance_logs
      FOR INSERT WITH CHECK (
          user_id = auth.uid() AND
          org_id IN (SELECT org_id FROM users WHERE id = auth.uid())
      );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own attendance" ON attendance_logs
      FOR UPDATE USING (user_id = auth.uid());
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Site Inductions Policies
DO $$ BEGIN
  CREATE POLICY "Users can view org inductions" ON site_inductions
      FOR SELECT USING (org_id IN (
          SELECT org_id FROM users WHERE id = auth.uid()
      ));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own inductions" ON site_inductions
      FOR INSERT WITH CHECK (
          user_id = auth.uid() AND
          org_id IN (SELECT org_id FROM users WHERE id = auth.uid())
      );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Toolbox Talks Policies
DO $$ BEGIN
  CREATE POLICY "Users can view org toolbox talks" ON toolbox_talks
      FOR SELECT USING (org_id IN (
          SELECT org_id FROM users WHERE id = auth.uid()
      ));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Supervisors can insert toolbox talks" ON toolbox_talks
      FOR INSERT WITH CHECK (
          created_by = auth.uid() AND
          org_id IN (SELECT org_id FROM users WHERE id = auth.uid())
      );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Toolbox Talk Acknowledgements Policies
DO $$ BEGIN
  CREATE POLICY "Users can view org toolbox talk acks" ON toolbox_talk_acknowledgements
      FOR SELECT USING (
          user_id = auth.uid() OR
          EXISTS (
              SELECT 1 FROM users
              WHERE id = auth.uid() AND role IN ('director', 'supervisor')
          )
      );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own toolbox talk acks" ON toolbox_talk_acknowledgements
      FOR INSERT WITH CHECK (user_id = auth.uid());
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Daily Startup Logs Policies
DO $$ BEGIN
  CREATE POLICY "Users can view org startup logs" ON daily_startup_logs
      FOR SELECT USING (org_id IN (
          SELECT org_id FROM users WHERE id = auth.uid()
      ));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own startup logs" ON daily_startup_logs
      FOR INSERT WITH CHECK (
          user_id = auth.uid() AND
          org_id IN (SELECT org_id FROM users WHERE id = auth.uid())
      );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
