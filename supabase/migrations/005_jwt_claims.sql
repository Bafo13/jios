-- ============================================================
-- JIOS Migration: 005_jwt_claims.sql
-- Functions to sync JIOS user role, org_id, and permissions
-- into Supabase Auth JWT custom claims automatically.
-- ============================================================

-- Helper to bundle claims into JSONB
CREATE OR REPLACE FUNCTION get_user_jwt_claims(target_user_id uuid)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT jsonb_build_object(
    'role', u.role,
    'org_id', u.org_id,
    'branch_id', u.branch_id,
    'permissions', COALESCE(
      (
        SELECT jsonb_agg(flag_code)
        FROM permission_flags
        WHERE user_id = u.id
      ),
      '[]'::jsonb
    )
  )
  FROM users u
  WHERE u.id = target_user_id;
$$;

-- Trigger function to update the auth.users raw_app_meta_data
CREATE OR REPLACE FUNCTION update_user_jwt_metadata()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  claims jsonb;
  target_user_id uuid;
BEGIN
  IF TG_TABLE_NAME = 'users' THEN
    IF TG_OP = 'DELETE' THEN
      target_user_id := OLD.id;
    ELSE
      target_user_id := NEW.id;
    END IF;
  ELSE
    IF TG_OP = 'DELETE' THEN
      target_user_id := OLD.user_id;
    ELSE
      target_user_id := NEW.user_id;
    END IF;
  END IF;

  claims := get_user_jwt_claims(target_user_id);

  UPDATE auth.users
  SET raw_app_meta_data = raw_app_meta_data || claims
  WHERE id = target_user_id;

  RETURN NULL;
END;
$$;

-- Attach trigger to permission_flags table (assuming it's a join table or holds user permissions directly based on existing 004 schema)
DROP TRIGGER IF EXISTS on_permission_change ON permission_flags;
CREATE TRIGGER on_permission_change
  AFTER INSERT OR UPDATE OR DELETE ON permission_flags
  FOR EACH ROW
  EXECUTE FUNCTION update_user_jwt_metadata();

-- Attach trigger to users table for role/org changes
DROP TRIGGER IF EXISTS on_user_change ON users;
CREATE TRIGGER on_user_change
  AFTER UPDATE OF role, org_id, branch_id ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_user_jwt_metadata();
