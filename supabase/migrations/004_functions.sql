-- ============================================================
-- JIOS Phase 1 — Migration 004: DB Functions & Triggers
-- Attendance colour logic, updated_at auto-update, stock triggers
-- ============================================================

-- ============================================================
-- Auto-update updated_at on every mutation
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Apply to all tables that have updated_at
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'organisations','branches','users','projects','tasks',
      'production_jobs','production_stages','deliveries',
      'variations','material_requests','daily_reports',
      'drawings','drawing_revisions','suppliers','requirements',
      'purchase_orders','po_line_items','stock_items','stocktakes',
      'warranties','warranty_claims','snag_items','ai_project_configs'
    ])
  LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_updated_at_%s BEFORE UPDATE ON %s
       FOR EACH ROW EXECUTE FUNCTION update_updated_at()',
      tbl, tbl
    );
  END LOOP;
END $$;

-- ============================================================
-- Attendance colour calculation
-- Returns: 'green' | 'amber' | 'red' | 'white'
-- ============================================================
CREATE OR REPLACE FUNCTION calculate_attendance_colour(
  p_user_id UUID,
  p_work_date DATE,
  p_org_id UUID
) RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_day_of_week INTEGER;
  v_clock_in TIMESTAMPTZ;
  v_clock_out TIMESTAMPTZ;
  v_scheduled_start TIME := '07:00:00';
  v_late_threshold INTERVAL := INTERVAL '15 minutes';
  v_has_geo_fail BOOLEAN := false;
  v_has_late BOOLEAN := false;
  v_has_early_departure BOOLEAN := false;
  v_no_clockout BOOLEAN := false;
BEGIN
  -- Weekend check (1=Sunday, 7=Saturday in ISO)
  v_day_of_week := EXTRACT(ISODOW FROM p_work_date);
  IF v_day_of_week IN (6, 7) THEN
    RETURN 'white';
  END IF;

  -- Check if any events exist for this user on this date
  SELECT MIN(recorded_at) INTO v_clock_in
  FROM attendance_events
  WHERE user_id = p_user_id
    AND org_id = p_org_id
    AND event_type = 'clock_in'
    AND DATE(recorded_at AT TIME ZONE 'Africa/Johannesburg') = p_work_date;

  IF v_clock_in IS NULL THEN
    RETURN 'red'; -- Absent
  END IF;

  -- Check for clock-out
  SELECT MAX(recorded_at) INTO v_clock_out
  FROM attendance_events
  WHERE user_id = p_user_id
    AND org_id = p_org_id
    AND event_type = 'clock_out'
    AND DATE(recorded_at AT TIME ZONE 'Africa/Johannesburg') = p_work_date;

  IF v_clock_out IS NULL THEN
    v_no_clockout := true;
  END IF;

  -- Check for late clock-in (more than 15 min after scheduled start)
  IF (v_clock_in AT TIME ZONE 'Africa/Johannesburg')::TIME > (v_scheduled_start + v_late_threshold) THEN
    v_has_late := true;
  END IF;

  -- Check for geo-fence failure
  SELECT EXISTS(
    SELECT 1 FROM attendance_events
    WHERE user_id = p_user_id
      AND org_id = p_org_id
      AND geo_fence_compliant = false
      AND DATE(recorded_at AT TIME ZONE 'Africa/Johannesburg') = p_work_date
  ) INTO v_has_geo_fail;

  IF v_has_late OR v_has_geo_fail OR v_no_clockout THEN
    RETURN 'amber';
  END IF;

  RETURN 'green';
END;
$$;

-- ============================================================
-- Stock status recalculation trigger
-- Fires when current_quantity changes on stock_items
-- ============================================================
CREATE OR REPLACE FUNCTION recalculate_stock_status()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.current_quantity <= 0 THEN
    NEW.status := 'zero';
  ELSIF NEW.current_quantity <= (NEW.minimum_quantity * 0.5) THEN
    NEW.status := 'critical';
  ELSIF NEW.current_quantity <= NEW.minimum_quantity THEN
    NEW.status := 'low';
  ELSE
    NEW.status := 'ok';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_stock_status
  BEFORE INSERT OR UPDATE OF current_quantity ON stock_items
  FOR EACH ROW EXECUTE FUNCTION recalculate_stock_status();

-- ============================================================
-- Auto-create requirement when stock goes low
-- ============================================================
CREATE OR REPLACE FUNCTION auto_create_stock_requirement()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  -- Only fire when status transitions to 'low', 'critical', or 'zero'
  IF (OLD.status = 'ok' OR OLD.status IS NULL)
     AND NEW.status IN ('low', 'critical', 'zero') THEN
    INSERT INTO requirements (
      org_id, branch_id, item_name, quantity_needed, unit,
      urgency, source, status
    ) VALUES (
      NEW.org_id,
      NEW.branch_id,
      NEW.name,
      COALESCE(NEW.reorder_quantity, NEW.minimum_quantity * 2),
      NEW.unit,
      CASE WHEN NEW.status = 'zero' THEN 'urgent' ELSE 'normal' END,
      'inventory_alert',
      'pending'
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_auto_requirement
  AFTER UPDATE OF status ON stock_items
  FOR EACH ROW EXECUTE FUNCTION auto_create_stock_requirement();

-- ============================================================
-- Get user permissions as array (called by auth JWT builder)
-- ============================================================
CREATE OR REPLACE FUNCTION get_user_permissions(p_user_id UUID)
RETURNS TEXT[] LANGUAGE SQL SECURITY DEFINER AS $$
  SELECT ARRAY_AGG(flag_code ORDER BY flag_code)
  FROM permission_flags
  WHERE user_id = p_user_id;
$$;

-- ============================================================
-- Geo-fence check: is the clock-in location within site radius?
-- Returns TRUE if within radius OR if radius check should be skipped
-- ============================================================
CREATE OR REPLACE FUNCTION check_geo_fence(
  p_project_id UUID,
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION
) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_site_location geography;
  v_radius_m INTEGER;
  v_qr_primary BOOLEAN;
BEGIN
  SELECT site_location, geo_fence_radius_m, qr_primary_mode
  INTO v_site_location, v_radius_m, v_qr_primary
  FROM projects WHERE id = p_project_id AND deleted_at IS NULL;

  IF NOT FOUND OR v_site_location IS NULL OR v_qr_primary THEN
    RETURN true; -- No fence configured, or QR primary mode
  END IF;

  RETURN ST_DWithin(
    v_site_location,
    ST_MakePoint(p_lng, p_lat)::geography,
    v_radius_m
  );
END;
$$;
