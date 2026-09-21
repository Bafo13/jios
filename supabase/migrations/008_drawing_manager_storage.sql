-- ============================================================
-- Migration 008: Drawing Manager Storage Setup
-- ============================================================

-- If you are running this from the Supabase Dashboard, uncomment and run:
-- INSERT INTO storage.buckets (id, name, public)
--   VALUES ('drawings', 'drawings', false)
--   ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies for the drawings bucket
-- Note: 'drawings' bucket should be private (public = false)

DO $$ BEGIN
  CREATE POLICY "Drawings are viewable by authenticated users"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'drawings' AND auth.role() = 'authenticated');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Drawings can be uploaded by authenticated users"
    ON storage.objects FOR INSERT
    WITH CHECK (bucket_id = 'drawings' AND auth.role() = 'authenticated');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Drawings can be updated by authenticated users"
    ON storage.objects FOR UPDATE
    USING (bucket_id = 'drawings' AND auth.role() = 'authenticated');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
