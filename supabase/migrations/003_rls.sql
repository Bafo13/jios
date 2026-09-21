-- ============================================================
-- JIOS Phase 1 — Migration 003: Row Level Security Policies
-- Every table locked to org_id. Role-based access enforced.
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE permission_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE permission_change_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_rework_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_acknowledgements ENABLE ROW LEVEL SECURITY;
ALTER TABLE snag_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_daily_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE toolbox_talks ENABLE ROW LEVEL SECURITY;
ALTER TABLE toolbox_acknowledgements ENABLE ROW LEVEL SECURITY;
ALTER TABLE ppe_confirmations ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_inductions ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE factory_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE drawing_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE loading_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_handovers ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_gps_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_project_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE variations ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_instructions ENABLE ROW LEVEL SECURITY;
ALTER TABLE material_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE warranties ENABLE ROW LEVEL SECURITY;
ALTER TABLE warranty_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE drawings ENABLE ROW LEVEL SECURITY;
ALTER TABLE drawing_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE drawing_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE po_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE stocktakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE stocktake_items ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- HELPER: Extract org_id and role from JWT
-- ============================================================
-- auth.jwt()->'app_metadata'->>'org_id' gives the org_id string
-- auth.jwt()->'app_metadata'->>'role' gives the role string
-- auth.uid() gives the user UUID

-- ============================================================
-- ORGANISATIONS — Director only reads their own org
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS org_read ON organisations;
CREATE POLICY org_read ON organisations FOR SELECT
  USING (id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

-- ============================================================
-- BRANCHES — All org members can read; Director manages
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS branches_read ON branches;
CREATE POLICY branches_read ON branches FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND deleted_at IS NULL);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS branches_manage ON branches;
CREATE POLICY branches_manage ON branches FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director');

-- ============================================================
-- USERS — All org members see their org; Director manages
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS users_read_own_org ON users;
CREATE POLICY users_read_own_org ON users FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND deleted_at IS NULL);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS users_update_self ON users;
CREATE POLICY users_update_self ON users FOR UPDATE
  USING (id = auth.uid() AND org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS users_manage ON users;
CREATE POLICY users_manage ON users FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director');

-- ============================================================
-- PERMISSION FLAGS — Director manages; users read own
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS permissions_read_own ON permission_flags;
CREATE POLICY permissions_read_own ON permission_flags FOR SELECT
  USING (user_id = auth.uid() AND org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS permissions_director_read ON permission_flags;
CREATE POLICY permissions_director_read ON permission_flags FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director');

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS permissions_director_manage ON permission_flags;
CREATE POLICY permissions_director_manage ON permission_flags FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director');

-- ============================================================
-- PROJECTS — Director: all; Supervisor: assigned only; Others: via tasks
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS projects_director ON projects;
CREATE POLICY projects_director ON projects FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director' AND deleted_at IS NULL);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS projects_supervisor ON projects;
CREATE POLICY projects_supervisor ON projects FOR SELECT
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND (auth.jwt()->'app_metadata'->>'role') = 'supervisor'
    AND deleted_at IS NULL
    AND id IN (
      SELECT project_id FROM project_assignments
      WHERE user_id = auth.uid() AND removed_at IS NULL
    )
  );

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS projects_staff ON projects;
CREATE POLICY projects_staff ON projects FOR SELECT
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND (auth.jwt()->'app_metadata'->>'role') IN ('field_staff', 'factory_staff', 'driver', 'subcontractor', 'drawing_manager')
    AND deleted_at IS NULL
    AND id IN (
      SELECT project_id FROM project_assignments
      WHERE user_id = auth.uid() AND removed_at IS NULL
    )
  );

-- ============================================================
-- PROJECT ASSIGNMENTS
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS pa_director ON project_assignments;
CREATE POLICY pa_director ON project_assignments FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director');

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS pa_supervisor_read ON project_assignments;
CREATE POLICY pa_supervisor_read ON project_assignments FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'supervisor');

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS pa_staff_read_own ON project_assignments;
CREATE POLICY pa_staff_read_own ON project_assignments FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND user_id = auth.uid());

-- ============================================================
-- TASKS — Director/Supervisor: manage; Staff: assigned tasks
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS tasks_director ON tasks;
CREATE POLICY tasks_director ON tasks FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director' AND deleted_at IS NULL);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS tasks_supervisor ON tasks;
CREATE POLICY tasks_supervisor ON tasks FOR ALL
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND (auth.jwt()->'app_metadata'->>'role') = 'supervisor'
    AND deleted_at IS NULL
    AND project_id IN (
      SELECT project_id FROM project_assignments
      WHERE user_id = auth.uid() AND removed_at IS NULL
    )
  );

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS tasks_staff_assigned ON tasks;
CREATE POLICY tasks_staff_assigned ON tasks FOR SELECT
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND auth.uid() = ANY(assigned_to)
    AND deleted_at IS NULL
  );

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS tasks_staff_update ON tasks;
CREATE POLICY tasks_staff_update ON tasks FOR UPDATE
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND auth.uid() = ANY(assigned_to)
    AND status IN ('not_started', 'in_progress', 'rework_required')
  );

-- ============================================================
-- TASK COMPLETIONS, REWORK, ACKNOWLEDGEMENTS
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS task_completions_director ON task_completions;
CREATE POLICY task_completions_director ON task_completions FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director');

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS task_completions_supervisor ON task_completions;
CREATE POLICY task_completions_supervisor ON task_completions FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'supervisor');

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS task_completions_staff_insert ON task_completions;
CREATE POLICY task_completions_staff_insert ON task_completions FOR INSERT
  WITH CHECK (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND user_id = auth.uid());

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS task_completions_staff_read ON task_completions;
CREATE POLICY task_completions_staff_read ON task_completions FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND user_id = auth.uid());

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS rework_events_read ON task_rework_events;
CREATE POLICY rework_events_read ON task_rework_events FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS rework_events_insert ON task_rework_events;
CREATE POLICY rework_events_insert ON task_rework_events FOR INSERT
  WITH CHECK (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

-- ============================================================
-- ATTENDANCE EVENTS (IMMUTABLE — INSERT only, no UPDATE/DELETE)
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS attendance_insert_self ON attendance_events;
CREATE POLICY attendance_insert_self ON attendance_events FOR INSERT
  WITH CHECK (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND user_id = auth.uid());

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS attendance_read_supervisor ON attendance_events;
CREATE POLICY attendance_read_supervisor ON attendance_events FOR SELECT
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND (
      (auth.jwt()->'app_metadata'->>'role') IN ('director', 'supervisor')
      OR user_id = auth.uid()
    )
  );

-- ============================================================
-- DAILY STARTUP — Toolbox Talks, PPE, Inductions
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS toolbox_talks_read ON toolbox_talks;
CREATE POLICY toolbox_talks_read ON toolbox_talks FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS toolbox_talks_manage ON toolbox_talks;
CREATE POLICY toolbox_talks_manage ON toolbox_talks FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') IN ('director', 'supervisor'));

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS toolbox_ack_insert ON toolbox_acknowledgements;
CREATE POLICY toolbox_ack_insert ON toolbox_acknowledgements FOR INSERT
  WITH CHECK (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND user_id = auth.uid());

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS toolbox_ack_read ON toolbox_acknowledgements;
CREATE POLICY toolbox_ack_read ON toolbox_acknowledgements FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS ppe_insert ON ppe_confirmations;
CREATE POLICY ppe_insert ON ppe_confirmations FOR INSERT
  WITH CHECK (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND user_id = auth.uid());

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS ppe_read ON ppe_confirmations;
CREATE POLICY ppe_read ON ppe_confirmations FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (user_id = auth.uid() OR (auth.jwt()->'app_metadata'->>'role') IN ('director', 'supervisor')));

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS induction_insert ON site_inductions;
CREATE POLICY induction_insert ON site_inductions FOR INSERT
  WITH CHECK (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND user_id = auth.uid());

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS induction_read ON site_inductions;
CREATE POLICY induction_read ON site_inductions FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

-- ============================================================
-- INCIDENTS (IMMUTABLE — INSERT only)
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS incidents_insert ON incidents;
CREATE POLICY incidents_insert ON incidents FOR INSERT
  WITH CHECK (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND reported_by = auth.uid());

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS incidents_read ON incidents;
CREATE POLICY incidents_read ON incidents FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (
    (auth.jwt()->'app_metadata'->>'role') IN ('director', 'supervisor')
    OR reported_by = auth.uid()
  ));

-- ============================================================
-- PRODUCTION JOBS — Director/Factory Supervisor: all; Factory Staff: own
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS pjobs_director ON production_jobs;
CREATE POLICY pjobs_director ON production_jobs FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director' AND deleted_at IS NULL);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS pjobs_supervisor ON production_jobs;
CREATE POLICY pjobs_supervisor ON production_jobs FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'supervisor' AND deleted_at IS NULL);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS pjobs_factory_staff ON production_jobs;
CREATE POLICY pjobs_factory_staff ON production_jobs FOR SELECT
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND (auth.jwt()->'app_metadata'->>'role') = 'factory_staff'
    AND assigned_to = auth.uid()
    AND deleted_at IS NULL
  );

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS pjobs_factory_update ON production_jobs;
CREATE POLICY pjobs_factory_update ON production_jobs FOR UPDATE
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND (auth.jwt()->'app_metadata'->>'role') = 'factory_staff'
    AND assigned_to = auth.uid()
  );

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS pstages_read ON production_stages;
CREATE POLICY pstages_read ON production_stages FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS pstages_factory_update ON production_stages;
CREATE POLICY pstages_factory_update ON production_stages FOR UPDATE
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') IN ('director', 'supervisor', 'factory_staff'));

-- ============================================================
-- DELIVERIES — Director: all; Driver: own; Supervisor P14: read
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS deliveries_director ON deliveries;
CREATE POLICY deliveries_director ON deliveries FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director' AND deleted_at IS NULL);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS deliveries_driver ON deliveries;
CREATE POLICY deliveries_driver ON deliveries FOR SELECT
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND (auth.jwt()->'app_metadata'->>'role') = 'driver'
    AND driver_id = auth.uid()
    AND deleted_at IS NULL
  );

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS deliveries_driver_update ON deliveries;
CREATE POLICY deliveries_driver_update ON deliveries FOR UPDATE
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND (auth.jwt()->'app_metadata'->>'role') = 'driver'
    AND driver_id = auth.uid()
  );

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS deliveries_supervisor_read ON deliveries;
CREATE POLICY deliveries_supervisor_read ON deliveries FOR SELECT
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND (auth.jwt()->'app_metadata'->>'role') = 'supervisor'
    AND deleted_at IS NULL
  );

-- Vehicle checks, loading, handovers
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS vehicle_checks_read ON vehicle_checks;
CREATE POLICY vehicle_checks_read ON vehicle_checks FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS vehicle_checks_insert ON vehicle_checks;
CREATE POLICY vehicle_checks_insert ON vehicle_checks FOR INSERT
  WITH CHECK (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND driver_id = auth.uid());

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS loading_read ON loading_records;
CREATE POLICY loading_read ON loading_records FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS loading_insert ON loading_records;
CREATE POLICY loading_insert ON loading_records FOR INSERT
  WITH CHECK (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND driver_id = auth.uid());

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS handover_read ON delivery_handovers;
CREATE POLICY handover_read ON delivery_handovers FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS handover_insert ON delivery_handovers;
CREATE POLICY handover_insert ON delivery_handovers FOR INSERT
  WITH CHECK (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

-- ============================================================
-- NOTIFICATIONS — Users read their own
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS notifications_read_own ON notifications;
CREATE POLICY notifications_read_own ON notifications FOR SELECT
  USING (recipient_id = auth.uid() AND org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS notifications_update_own ON notifications;
CREATE POLICY notifications_update_own ON notifications FOR UPDATE
  USING (recipient_id = auth.uid() AND org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

-- ============================================================
-- VARIATIONS, MATERIAL REQUESTS
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS variations_director ON variations;
CREATE POLICY variations_director ON variations FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director');

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS variations_supervisor ON variations;
CREATE POLICY variations_supervisor ON variations FOR ALL
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND (auth.jwt()->'app_metadata'->>'role') = 'supervisor'
    AND project_id IN (SELECT project_id FROM project_assignments WHERE user_id = auth.uid() AND removed_at IS NULL)
  );

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS material_requests_read ON material_requests;
CREATE POLICY material_requests_read ON material_requests FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (
    (auth.jwt()->'app_metadata'->>'role') IN ('director', 'supervisor')
    OR requested_by = auth.uid()
  ));

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS material_requests_insert ON material_requests;
CREATE POLICY material_requests_insert ON material_requests FOR INSERT
  WITH CHECK (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND requested_by = auth.uid());

-- ============================================================
-- DAILY REPORTS
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS daily_reports_director ON daily_reports;
CREATE POLICY daily_reports_director ON daily_reports FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director');

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS daily_reports_supervisor ON daily_reports;
CREATE POLICY daily_reports_supervisor ON daily_reports FOR ALL
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND (auth.jwt()->'app_metadata'->>'role') = 'supervisor'
    AND supervisor_id = auth.uid()
  );

-- ============================================================
-- CHAT
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS chat_channels_read ON chat_channels;
CREATE POLICY chat_channels_read ON chat_channels FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND auth.uid() = ANY(participants));

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS chat_messages_read ON chat_messages;
CREATE POLICY chat_messages_read ON chat_messages FOR SELECT
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND deleted_at IS NULL
    AND channel_id IN (SELECT id FROM chat_channels WHERE auth.uid() = ANY(participants))
  );

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS chat_messages_insert ON chat_messages;
CREATE POLICY chat_messages_insert ON chat_messages FOR INSERT
  WITH CHECK (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND sender_id = auth.uid()
    AND channel_id IN (SELECT id FROM chat_channels WHERE auth.uid() = ANY(participants))
  );

-- ============================================================
-- DRAWING MANAGER — P22 holders and Director
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS drawings_read ON drawings;
CREATE POLICY drawings_read ON drawings FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND deleted_at IS NULL);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS drawings_manage ON drawings;
CREATE POLICY drawings_manage ON drawings FOR ALL
  USING (
    org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID
    AND (
      (auth.jwt()->'app_metadata'->>'role') = 'director'
      OR (auth.jwt()->'app_metadata'->>'role') = 'drawing_manager'
    )
  );

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS drawing_revisions_read ON drawing_revisions;
CREATE POLICY drawing_revisions_read ON drawing_revisions FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS drawing_assignments_read ON drawing_assignments;
CREATE POLICY drawing_assignments_read ON drawing_assignments FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND revoked_at IS NULL);

-- ============================================================
-- PROCUREMENT (P23 holders and Director)
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS suppliers_read ON suppliers;
CREATE POLICY suppliers_read ON suppliers FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND deleted_at IS NULL);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS suppliers_manage ON suppliers;
CREATE POLICY suppliers_manage ON suppliers FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director');

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS requirements_read ON requirements;
CREATE POLICY requirements_read ON requirements FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND deleted_at IS NULL);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS requirements_insert ON requirements;
CREATE POLICY requirements_insert ON requirements FOR INSERT
  WITH CHECK (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS purchase_orders_director ON purchase_orders;
CREATE POLICY purchase_orders_director ON purchase_orders FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director' AND deleted_at IS NULL);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS purchase_orders_read ON purchase_orders;
CREATE POLICY purchase_orders_read ON purchase_orders FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND deleted_at IS NULL);

-- ============================================================
-- INVENTORY
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS stock_items_read ON stock_items;
CREATE POLICY stock_items_read ON stock_items FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND deleted_at IS NULL);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS stock_items_manage ON stock_items;
CREATE POLICY stock_items_manage ON stock_items FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') = 'director');

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS stock_movements_insert ON stock_movements;
CREATE POLICY stock_movements_insert ON stock_movements FOR INSERT
  WITH CHECK (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND recorded_by = auth.uid());

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS stock_movements_read ON stock_movements;
CREATE POLICY stock_movements_read ON stock_movements FOR SELECT
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

-- ============================================================
-- SERVICE TEMPLATES — all org members can read
-- ============================================================
DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS templates_read ON service_templates;
CREATE POLICY templates_read ON service_templates FOR SELECT
  USING (org_id IS NULL OR org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID);

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS templates_manage ON service_templates;
CREATE POLICY templates_manage ON service_templates FOR ALL
  USING (org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID AND (auth.jwt()->'app_metadata'->>'role') IN ('director', 'supervisor'));

DROP POLICY IF EXISTS ;DROP POLICY IF EXISTS template_tasks_read ON template_tasks;
CREATE POLICY template_tasks_read ON template_tasks FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM service_templates st
    WHERE st.id = template_id AND (st.org_id IS NULL OR st.org_id = (auth.jwt()->'app_metadata'->>'org_id')::UUID)
  ));
