-- ============================================================
-- JIOS Phase 1 — Migration 007: Task Management Enhancements
-- Adds:
--   1. snag_severity enum + severity column on snag_items
--   2. checklist_items JSONB on tasks (template-driven items)
--   3. rework_count on tasks + auto-increment trigger
--   4. deadline DATE on snag_items
--   5. reason_photo_url on task_rework_events
--   6. Supabase Storage bucket policies
--   7. increment_rework_count RPC
-- Run after 006_seed_templates.sql
-- ============================================================

-- 1. Snag severity enum
DO $$ BEGIN
  CREATE TYPE snag_severity AS ENUM ('minor', 'major', 'critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Add severity + deadline columns to snag_items
ALTER TABLE snag_items
  ADD COLUMN IF NOT EXISTS severity    snag_severity NOT NULL DEFAULT 'minor',
  ADD COLUMN IF NOT EXISTS deadline    DATE;

-- 3. Add checklist_items to tasks
--    Format: [{id: uuid, item: string, required: boolean}]
ALTER TABLE tasks
  ADD COLUMN IF NOT EXISTS checklist_items JSONB NOT NULL DEFAULT '[]';

-- 4. Add rework_count to tasks
ALTER TABLE tasks
  ADD COLUMN IF NOT EXISTS rework_count INTEGER NOT NULL DEFAULT 0;

-- 5. Add optional photo to rework events
ALTER TABLE task_rework_events
  ADD COLUMN IF NOT EXISTS reason_photo_url TEXT;

-- 6. Trigger: auto-increment rework_count when a rework event is inserted
CREATE OR REPLACE FUNCTION increment_task_rework_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE tasks
  SET
    status       = 'rework_required',
    rework_count = rework_count + 1,
    updated_at   = NOW()
  WHERE id = NEW.task_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_increment_rework ON task_rework_events;
CREATE TRIGGER trg_increment_rework
  AFTER INSERT ON task_rework_events
  FOR EACH ROW
  EXECUTE FUNCTION increment_task_rework_count();

-- 7. RPC for client-side use (fallback if trigger not available via Supabase client)
CREATE OR REPLACE FUNCTION increment_rework_count(task_id_param UUID)
RETURNS void AS $$
BEGIN
  UPDATE tasks
  SET
    status       = 'rework_required',
    rework_count = rework_count + 1,
    updated_at   = NOW()
  WHERE id = task_id_param;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. Storage bucket setup (idempotent via DO block)
-- These buckets must be created in the Supabase dashboard as well,
-- but this migration documents the intended policy config.

-- Task completion photos — public read, authenticated write
-- Run these in the Supabase dashboard > Storage if not using service role:
--
-- INSERT INTO storage.buckets (id, name, public)
--   VALUES ('task-photos', 'task-photos', true)
--   ON CONFLICT (id) DO NOTHING;
--
-- INSERT INTO storage.buckets (id, name, public)
--   VALUES ('voice-notes', 'voice-notes', false)
--   ON CONFLICT (id) DO NOTHING;
--
-- INSERT INTO storage.buckets (id, name, public)
--   VALUES ('snag-photos', 'snag-photos', true)
--   ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies for task-photos bucket
DO $$ BEGIN
  CREATE POLICY "org_members_upload_task_photos"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
      bucket_id = 'task-photos'
      AND (auth.jwt() ->> 'org_id') IS NOT NULL
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "public_read_task_photos"
    ON storage.objects FOR SELECT
    TO public
    USING (bucket_id = 'task-photos');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Storage RLS policies for voice-notes bucket (private)
DO $$ BEGIN
  CREATE POLICY "org_members_upload_voice_notes"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
      bucket_id = 'voice-notes'
      AND (auth.jwt() ->> 'org_id') IS NOT NULL
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "org_members_read_voice_notes"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
      bucket_id = 'voice-notes'
      AND (auth.jwt() ->> 'org_id') IS NOT NULL
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Storage RLS policies for snag-photos bucket
DO $$ BEGIN
  CREATE POLICY "org_members_upload_snag_photos"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
      bucket_id = 'snag-photos'
      AND (auth.jwt() ->> 'org_id') IS NOT NULL
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "public_read_snag_photos"
    ON storage.objects FOR SELECT
    TO public
    USING (bucket_id = 'snag-photos');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 9. Additional RLS policies for tasks (field staff can only see their own tasks)
-- These may already exist from 003_rls.sql — use DO blocks for safety

DO $$ BEGIN
  CREATE POLICY "field_staff_own_tasks_select"
    ON tasks FOR SELECT
    TO authenticated
    USING (
      org_id = (auth.jwt() ->> 'org_id')::UUID
      AND (
        (auth.jwt() ->> 'role') IN ('director', 'supervisor')
        OR auth.uid() = ANY(assigned_to)
      )
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "supervisor_create_tasks"
    ON tasks FOR INSERT
    TO authenticated
    WITH CHECK (
      org_id = (auth.jwt() ->> 'org_id')::UUID
      AND (auth.jwt() ->> 'role') IN ('director', 'supervisor')
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "task_update_by_role"
    ON tasks FOR UPDATE
    TO authenticated
    USING (
      org_id = (auth.jwt() ->> 'org_id')::UUID
      AND (
        (auth.jwt() ->> 'role') IN ('director', 'supervisor')
        OR auth.uid() = ANY(assigned_to)
      )
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 10. RLS for task_completions
DO $$ BEGIN
  CREATE POLICY "task_completions_insert"
    ON task_completions FOR INSERT
    TO authenticated
    WITH CHECK (
      org_id = (auth.jwt() ->> 'org_id')::UUID
      AND user_id = auth.uid()
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "task_completions_select"
    ON task_completions FOR SELECT
    TO authenticated
    USING (org_id = (auth.jwt() ->> 'org_id')::UUID);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 11. RLS for snag_items (severity + deadline now included)
DO $$ BEGIN
  CREATE POLICY "snag_items_org_access"
    ON snag_items FOR ALL
    TO authenticated
    USING (org_id = (auth.jwt() ->> 'org_id')::UUID)
    WITH CHECK (org_id = (auth.jwt() ->> 'org_id')::UUID);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================
-- NOTE: After running this migration, create the three Storage
-- buckets in the Supabase dashboard:
--   1. task-photos   (public)
--   2. voice-notes   (private)
--   3. snag-photos   (public)
-- ============================================================
