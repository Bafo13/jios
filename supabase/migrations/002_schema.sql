-- ============================================================
-- JIOS Phase 1 — Migration 002: Full Database Schema
-- All 22 table groups. Run after 001_enums.sql
-- Universal audit fields on every table:
--   id, created_at, updated_at, created_by, updated_by,
--   deleted_at, deleted_by, org_id, branch_id
-- ============================================================

-- Enable PostGIS for geographic data
CREATE EXTENSION IF NOT EXISTS postgis;
-- Enable pgvector for future AI embeddings (Phase 3)
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================================
-- GROUP 1 — IDENTITY: organisations, branches, users, permissions
-- ============================================================

CREATE TABLE organisations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  country         TEXT NOT NULL DEFAULT 'ZA',
  currency        TEXT NOT NULL DEFAULT 'ZAR',
  timezone        TEXT NOT NULL DEFAULT 'Africa/Johannesburg',
  subscription_plan TEXT NOT NULL DEFAULT 'free',
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE branches (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          UUID NOT NULL REFERENCES organisations(id),
  name            TEXT NOT NULL,
  city            TEXT NOT NULL,
  address         TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by      UUID,
  deleted_at      TIMESTAMPTZ,
  deleted_by      UUID
);

CREATE TABLE users (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id            UUID NOT NULL REFERENCES organisations(id),
  branch_id         UUID REFERENCES branches(id),
  -- Auth: phone is the primary login credential
  phone             TEXT NOT NULL,
  first_name        TEXT NOT NULL,
  last_name         TEXT NOT NULL,
  role              user_role NOT NULL DEFAULT 'field_staff',
  profile_photo_url TEXT,
  device_id         TEXT,
  is_active         BOOLEAN NOT NULL DEFAULT true,
  last_seen_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by        UUID,
  updated_by        UUID,
  deleted_at        TIMESTAMPTZ,
  deleted_by        UUID,
  UNIQUE(org_id, phone)
);

-- Permission flags table (P01-P24)
CREATE TABLE permission_flags (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id),
  org_id          UUID NOT NULL REFERENCES organisations(id),
  flag_code       TEXT NOT NULL,
  granted_by      UUID NOT NULL REFERENCES users(id),
  granted_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, flag_code)
);

-- IMMUTABLE: Permission change audit log
CREATE TABLE permission_change_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          UUID NOT NULL,
  target_user_id  UUID NOT NULL,
  changed_by      UUID NOT NULL,
  action          TEXT NOT NULL, -- 'granted' | 'revoked'
  flag_code       TEXT NOT NULL,
  changed_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GROUP 2 — PROJECTS
-- ============================================================

CREATE TABLE projects (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id                UUID NOT NULL REFERENCES organisations(id),
  branch_id             UUID REFERENCES branches(id),
  name                  TEXT NOT NULL,
  client_name           TEXT NOT NULL,
  client_phone          TEXT,
  site_address          TEXT NOT NULL,
  site_location         geography(POINT, 4326),
  service_type          service_type NOT NULL,
  supervisor_id         UUID REFERENCES users(id),
  start_date            DATE,
  estimated_end_date    DATE,
  actual_end_date       DATE,
  geo_fence_radius_m    INTEGER NOT NULL DEFAULT 100 CHECK (geo_fence_radius_m BETWEEN 50 AND 500),
  qr_primary_mode       BOOLEAN NOT NULL DEFAULT false,
  status                project_status NOT NULL DEFAULT 'active',
  health_score          INTEGER CHECK (health_score BETWEEN 0 AND 100),
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by            UUID NOT NULL,
  updated_by            UUID,
  deleted_at            TIMESTAMPTZ,
  deleted_by            UUID
);

CREATE TABLE project_assignments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES projects(id),
  user_id         UUID NOT NULL REFERENCES users(id),
  org_id          UUID NOT NULL,
  assigned_by     UUID NOT NULL,
  assigned_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  removed_at      TIMESTAMPTZ,
  removed_by      UUID,
  UNIQUE(project_id, user_id)
);

CREATE TABLE payment_milestones (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id            UUID NOT NULL REFERENCES projects(id),
  org_id                UUID NOT NULL,
  name                  TEXT NOT NULL,
  amount                NUMERIC(12,2) NOT NULL,
  trigger_description   TEXT NOT NULL,
  status                TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'invoiced', 'paid')),
  due_date              DATE,
  paid_at               TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by            UUID NOT NULL
);

CREATE TABLE project_files (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES projects(id),
  org_id          UUID NOT NULL,
  file_url        TEXT NOT NULL,
  file_type       TEXT NOT NULL, -- 'drawing' | 'reference' | 'quotation' | 'photo'
  file_name       TEXT NOT NULL,
  uploaded_by     UUID NOT NULL,
  uploaded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ,
  deleted_by      UUID
);

-- ============================================================
-- GROUP 3 — TEMPLATES (15 service templates + factory templates)
-- ============================================================

CREATE TABLE service_templates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          UUID,  -- NULL = system default, UUID = org custom
  service_type    service_type NOT NULL,
  name            TEXT NOT NULL,
  is_system_default BOOLEAN NOT NULL DEFAULT false,
  created_by      UUID,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ
);

CREATE TABLE template_tasks (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id           UUID NOT NULL REFERENCES service_templates(id),
  name                  TEXT NOT NULL,
  instructions          TEXT,
  estimated_hours       NUMERIC(4,1),
  sort_order            INTEGER NOT NULL DEFAULT 0,
  ppe_items             JSONB DEFAULT '[]',
  tools_required        JSONB DEFAULT '[]',
  is_universal          BOOLEAN NOT NULL DEFAULT false, -- 4 universal tasks cannot be removed
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GROUP 4 — TASKS
-- ============================================================

CREATE TABLE tasks (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id                UUID NOT NULL REFERENCES projects(id),
  org_id                    UUID NOT NULL,
  name                      TEXT NOT NULL,
  instructions              TEXT,
  instructions_voice_url    TEXT,
  assigned_to               UUID[] NOT NULL DEFAULT '{}',
  priority                  task_priority NOT NULL DEFAULT 'normal',
  status                    task_status NOT NULL DEFAULT 'not_started',
  estimated_hours           NUMERIC(4,1),
  delivery_dependency_id    UUID,  -- FK to deliveries — set when locked by delivery
  linked_package_id         UUID,  -- FK to factory_packages
  acknowledgement_required  BOOLEAN NOT NULL DEFAULT false,
  ppe_required              JSONB DEFAULT '[]',
  tools_required            JSONB DEFAULT '[]',
  reference_photo_url       TEXT,
  due_date                  DATE,
  started_at                TIMESTAMPTZ,
  completed_at              TIMESTAMPTZ,
  reviewed_by               UUID,
  reviewed_at               TIMESTAMPTZ,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by                UUID NOT NULL,
  updated_by                UUID,
  deleted_at                TIMESTAMPTZ,
  deleted_by                UUID
);

CREATE TABLE task_completions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id         UUID NOT NULL REFERENCES tasks(id),
  org_id          UUID NOT NULL,
  user_id         UUID NOT NULL REFERENCES users(id),
  photo_urls      TEXT[] NOT NULL DEFAULT '{}',
  voice_note_url  TEXT,
  checklist_items JSONB DEFAULT '[]',  -- [{item, checked}]
  submitted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- IMMUTABLE: Rework event log — never updated or deleted
CREATE TABLE task_rework_events (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id           UUID NOT NULL REFERENCES tasks(id),
  org_id            UUID NOT NULL,
  returned_by       UUID NOT NULL REFERENCES users(id),
  reason_voice_url  TEXT,
  reason_text       TEXT,
  returned_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- IMMUTABLE: Digital instruction acknowledgement record
CREATE TABLE task_acknowledgements (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id         UUID NOT NULL REFERENCES tasks(id),
  user_id         UUID NOT NULL REFERENCES users(id),
  org_id          UUID NOT NULL,
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  device_id       TEXT
);

CREATE TABLE snag_items (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID NOT NULL REFERENCES projects(id),
  org_id            UUID NOT NULL,
  task_id           UUID REFERENCES tasks(id),
  description       TEXT NOT NULL,
  voice_note_url    TEXT,
  photo_url         TEXT,
  status            TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'fixed', 'closed')),
  assigned_to       UUID REFERENCES users(id),
  fixed_at          TIMESTAMPTZ,
  fix_photo_url     TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by        UUID NOT NULL,
  deleted_at        TIMESTAMPTZ
);

-- ============================================================
-- GROUP 5 — ATTENDANCE (IMMUTABLE event sourcing model)
-- ============================================================

-- IMMUTABLE: Every attendance action is a new row — never updated
CREATE TABLE attendance_events (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES users(id),
  org_id                UUID NOT NULL,
  project_id            UUID REFERENCES projects(id),
  event_type            attendance_event_type NOT NULL,
  location              geography(POINT, 4326),
  geo_fence_compliant   BOOLEAN,
  clock_in_method       TEXT, -- 'gps' | 'qr' | 'manual_override'
  recorded_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE attendance_daily_summary (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id),
  org_id          UUID NOT NULL,
  project_id      UUID REFERENCES projects(id),
  work_date       DATE NOT NULL,
  clock_in_at     TIMESTAMPTZ,
  clock_out_at    TIMESTAMPTZ,
  total_minutes   INTEGER,
  break_minutes   INTEGER DEFAULT 0,
  overtime_minutes INTEGER DEFAULT 0,
  overtime_approved BOOLEAN,
  colour_status   TEXT DEFAULT 'white' CHECK (colour_status IN ('green', 'amber', 'red', 'white')),
  has_site_transfer BOOLEAN DEFAULT false,
  UNIQUE(user_id, work_date, project_id)
);

-- ============================================================
-- GROUP 6 — DAILY STARTUP (OHS Act legal records)
-- ============================================================

CREATE TABLE toolbox_talks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES projects(id),
  org_id          UUID NOT NULL,
  talk_date       DATE NOT NULL,
  content         TEXT NOT NULL,
  voice_note_url  TEXT,
  safety_focus    TEXT,
  illustration_url TEXT,
  created_by      UUID NOT NULL REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, talk_date)
);

-- IMMUTABLE: OHS Act legal record — one row per worker per talk
CREATE TABLE toolbox_acknowledgements (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talk_id         UUID NOT NULL REFERENCES toolbox_talks(id),
  user_id         UUID NOT NULL REFERENCES users(id),
  org_id          UUID NOT NULL,
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  device_id       TEXT,
  UNIQUE(talk_id, user_id)
);

-- IMMUTABLE: OHS Act — PPE confirmation record per user per day
CREATE TABLE ppe_confirmations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id),
  project_id      UUID NOT NULL REFERENCES projects(id),
  org_id          UUID NOT NULL,
  work_date       DATE NOT NULL,
  items_confirmed JSONB NOT NULL DEFAULT '[]', -- [{ item: string, confirmed: true }]
  confirmed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, project_id, work_date)
);

-- IMMUTABLE: OHS Act — Site induction per user per project (first visit only)
CREATE TABLE site_inductions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id),
  project_id      UUID NOT NULL REFERENCES projects(id),
  org_id          UUID NOT NULL,
  completed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  device_id       TEXT,
  UNIQUE(user_id, project_id)
);

-- ============================================================
-- GROUP 7 — INCIDENTS (IMMUTABLE)
-- ============================================================

CREATE TABLE incidents (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          UUID NOT NULL,
  project_id      UUID REFERENCES projects(id),
  reported_by     UUID NOT NULL REFERENCES users(id),
  type            incident_type NOT NULL,
  description     TEXT NOT NULL,
  voice_note_url  TEXT,
  photo_urls      TEXT[] DEFAULT '{}',
  location        geography(POINT, 4326),
  severity_level  INTEGER NOT NULL DEFAULT 2 CHECK (severity_level BETWEEN 1 AND 4),
  reported_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GROUP 8 — FACTORY PRODUCTION
-- ============================================================

CREATE TABLE production_jobs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES projects(id),
  org_id          UUID NOT NULL,
  job_number      TEXT NOT NULL,
  status          production_job_status NOT NULL DEFAULT 'not_started',
  assigned_to     UUID REFERENCES users(id),
  delivery_date   DATE,
  notes           TEXT,
  set_out_photos  TEXT[] DEFAULT '{}',
  set_out_submitted_at TIMESTAMPTZ,
  set_out_approved_at  TIMESTAMPTZ,
  set_out_approved_by  UUID,
  approved_for_dispatch_at TIMESTAMPTZ,
  approved_for_dispatch_by UUID,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by      UUID NOT NULL,
  updated_by      UUID,
  deleted_at      TIMESTAMPTZ,
  deleted_by      UUID,
  UNIQUE(org_id, job_number)
);

CREATE TABLE production_stages (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id                  UUID NOT NULL REFERENCES production_jobs(id),
  org_id                  UUID NOT NULL,
  stage_number            INTEGER NOT NULL CHECK (stage_number BETWEEN 1 AND 10),
  stage_name              TEXT NOT NULL,
  status                  stage_status NOT NULL DEFAULT 'not_started',
  completion_photos       TEXT[] DEFAULT '{}',
  quality_checklist_items JSONB DEFAULT '[]', -- [{item: string, checked: boolean}]
  voice_note_url          TEXT,
  submitted_at            TIMESTAMPTZ,
  reviewed_by             UUID,
  reviewed_at             TIMESTAMPTZ,
  rework_reason           TEXT,
  rework_voice_url        TEXT,
  UNIQUE(job_id, stage_number)
);

CREATE TABLE factory_packages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id          UUID NOT NULL REFERENCES production_jobs(id),
  org_id          UUID NOT NULL,
  qr_code         TEXT NOT NULL UNIQUE,
  description     TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'in_production' CHECK (status IN ('in_production', 'ready', 'loaded', 'delivered', 'damaged')),
  packed_at       TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE drawing_issues (
  id                            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id                        UUID NOT NULL REFERENCES production_jobs(id),
  org_id                        UUID NOT NULL,
  drawing_id                    UUID,  -- FK to drawings table (Group 20)
  reported_by                   UUID NOT NULL REFERENCES users(id),
  description                   TEXT NOT NULL,
  voice_note_url                TEXT,
  photo_urls                    TEXT[] DEFAULT '{}',
  status                        drawing_issue_status NOT NULL DEFAULT 'open',
  resolved_by                   UUID REFERENCES users(id),
  resolved_at                   TIMESTAMPTZ,
  resolution_voice_url          TEXT,
  resolved_by_drawing_manager   BOOLEAN DEFAULT false,
  resolution_uploaded_revision_id UUID,
  created_at                    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GROUP 9 — DELIVERY & LOGISTICS
-- ============================================================

CREATE TABLE deliveries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          UUID NOT NULL,
  job_id          UUID REFERENCES production_jobs(id),
  driver_id       UUID REFERENCES users(id),
  status          delivery_status NOT NULL DEFAULT 'scheduled',
  scheduled_date  DATE,
  departure_location  geography(POINT, 4326),
  destination_location geography(POINT, 4326),
  destination_address TEXT,
  arrived_at      TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by      UUID NOT NULL,
  deleted_at      TIMESTAMPTZ,
  deleted_by      UUID
);

CREATE TABLE vehicle_checks (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_id       UUID NOT NULL REFERENCES deliveries(id),
  org_id            UUID NOT NULL,
  driver_id         UUID NOT NULL REFERENCES users(id),
  check_type        vehicle_check_type NOT NULL,
  exterior_photos   TEXT[] NOT NULL DEFAULT '{}',  -- min 4 required (front, back, left, right)
  fuel_level        fuel_level NOT NULL DEFAULT 'full',
  odometer_reading  NUMERIC(10,1),
  tyres_ok          BOOLEAN,
  lights_ok         BOOLEAN,
  brakes_ok         BOOLEAN,
  oil_level_ok      BOOLEAN,
  is_safe_to_drive  BOOLEAN NOT NULL DEFAULT true,
  notes             TEXT,
  submitted_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- IMMUTABLE: Loading scan record
CREATE TABLE loading_records (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_id       UUID NOT NULL REFERENCES deliveries(id),
  org_id            UUID NOT NULL,
  driver_id         UUID NOT NULL,
  scanned_packages  JSONB NOT NULL DEFAULT '[]', -- [{package_id, qr_code, scanned_at}]
  truck_photo_url   TEXT,
  submitted_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- IMMUTABLE: Delivery handover record
CREATE TABLE delivery_handovers (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_id           UUID NOT NULL REFERENCES deliveries(id),
  org_id                UUID NOT NULL,
  driver_id             UUID NOT NULL,
  supervisor_id         UUID,
  packages_received     JSONB NOT NULL DEFAULT '[]',
  damaged_packages      JSONB NOT NULL DEFAULT '[]',  -- [{package_id, photo_url, description}]
  driver_confirmed_at   TIMESTAMPTZ,
  supervisor_confirmed_at TIMESTAMPTZ,
  both_confirmed_at     TIMESTAMPTZ
);

-- IMMUTABLE: GPS tracking events for Moses while driving
CREATE TABLE vehicle_gps_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_id     UUID NOT NULL REFERENCES deliveries(id),
  driver_id       UUID NOT NULL REFERENCES users(id),
  org_id          UUID NOT NULL,
  location        geography(POINT, 4326) NOT NULL,
  speed_kmh       NUMERIC(5,1),
  recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GROUP 10 — AI (tables created now, populated in Phase 2+3)
-- ============================================================

-- IMMUTABLE: AI conversation log
CREATE TABLE ai_conversations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID REFERENCES projects(id),
  org_id          UUID NOT NULL,
  user_id         UUID NOT NULL REFERENCES users(id),
  question_text   TEXT NOT NULL,
  response_text   TEXT,
  confidence_score NUMERIC(4,3),
  action_taken    ai_action,
  source_cited    TEXT,
  boss_busy_session_id UUID,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ai_project_configs (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id            UUID NOT NULL REFERENCES projects(id) UNIQUE,
  org_id                UUID NOT NULL,
  system_prompt         TEXT,
  approval_limit_amount NUMERIC(12,2) DEFAULT 500,
  escalation_rules      JSONB DEFAULT '{}',
  knowledge_items       JSONB DEFAULT '[]',
  boss_busy_active      BOOLEAN NOT NULL DEFAULT false,
  boss_busy_session_id  UUID,
  boss_busy_activated_at TIMESTAMPTZ,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by            UUID
);

-- Phase 3 — pgvector embeddings table (created now, populated later)
CREATE TABLE knowledge_embeddings (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id            UUID NOT NULL,
  project_id        UUID REFERENCES projects(id),
  knowledge_item_id UUID,
  content_text      TEXT,
  embedding         vector(1536),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GROUP 11 — NOTIFICATIONS
-- ============================================================

CREATE TABLE notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          UUID NOT NULL,
  recipient_id    UUID NOT NULL REFERENCES users(id),
  type            TEXT NOT NULL,
  priority_level  INTEGER NOT NULL DEFAULT 2 CHECK (priority_level BETWEEN 1 AND 4),
  title           TEXT NOT NULL,
  body            TEXT NOT NULL,
  data            JSONB DEFAULT '{}',
  read_at         TIMESTAMPTZ,
  push_sent_at    TIMESTAMPTZ,
  whatsapp_sent_at TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GROUP 12 — ISSUES, VARIATIONS & MATERIAL REQUESTS
-- ============================================================

CREATE TABLE variations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES projects(id),
  org_id          UUID NOT NULL,
  description     TEXT NOT NULL,
  voice_note_url  TEXT,
  photo_url       TEXT,
  status          variation_status NOT NULL DEFAULT 'pending',
  cost            NUMERIC(12,2),
  submitted_by    UUID NOT NULL REFERENCES users(id),
  submitted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_by     UUID REFERENCES users(id),
  approved_at     TIMESTAMPTZ,
  client_notified_at TIMESTAMPTZ,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE client_instructions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES projects(id),
  org_id          UUID NOT NULL,
  description     TEXT NOT NULL,
  voice_note_url  TEXT,
  photo_url       TEXT,
  submitted_by    UUID NOT NULL REFERENCES users(id),
  submitted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE material_requests (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES projects(id),
  org_id          UUID NOT NULL,
  requested_by    UUID NOT NULL REFERENCES users(id),
  items           JSONB NOT NULL DEFAULT '[]', -- [{name, quantity, unit}]
  status          material_request_status NOT NULL DEFAULT 'pending',
  cost_estimate   NUMERIC(12,2),
  urgency         TEXT NOT NULL DEFAULT 'normal' CHECK (urgency IN ('urgent', 'normal', 'planned')),
  voice_note_url  TEXT,
  approved_by     UUID REFERENCES users(id),
  approved_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GROUP 13 — DAILY REPORTS
-- ============================================================

CREATE TABLE daily_reports (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id              UUID NOT NULL REFERENCES projects(id),
  org_id                  UUID NOT NULL,
  supervisor_id           UUID NOT NULL REFERENCES users(id),
  work_date               DATE NOT NULL,
  status                  report_status NOT NULL DEFAULT 'draft',
  summary_voice_url       TEXT,
  auto_generated_content  JSONB DEFAULT '{}', -- compiled from day events
  submitted_at            TIMESTAMPTZ,
  read_by_director_at     TIMESTAMPTZ,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, work_date)
);

-- ============================================================
-- GROUP 14 — TEAM CHAT
-- ============================================================

CREATE TABLE chat_channels (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          UUID NOT NULL,
  project_id      UUID REFERENCES projects(id),
  name            TEXT NOT NULL,
  participants    UUID[] NOT NULL DEFAULT '{}',
  is_ai_enabled   BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by      UUID NOT NULL
);

CREATE TABLE chat_messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id      UUID NOT NULL REFERENCES chat_channels(id),
  org_id          UUID NOT NULL,
  sender_id       UUID NOT NULL REFERENCES users(id),
  content         TEXT,
  voice_note_url  TEXT,
  photo_url       TEXT,
  message_type    chat_message_type NOT NULL DEFAULT 'text',
  is_ai           BOOLEAN NOT NULL DEFAULT false,
  ai_confidence   NUMERIC(4,3),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ
);

-- ============================================================
-- GROUP 15 — HANDOVER & WARRANTY
-- ============================================================

CREATE TABLE warranties (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id              UUID NOT NULL REFERENCES projects(id) UNIQUE,
  org_id                  UUID NOT NULL,
  period_months           INTEGER NOT NULL DEFAULT 12,
  coverage_description    TEXT NOT NULL,
  activated_at            TIMESTAMPTZ,
  expires_at              TIMESTAMPTZ,
  client_sign_off_voice   TEXT,
  lessons_learned_voice   TEXT,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by              UUID NOT NULL
);

CREATE TABLE warranty_claims (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  warranty_id         UUID NOT NULL REFERENCES warranties(id),
  project_id          UUID NOT NULL REFERENCES projects(id),
  org_id              UUID NOT NULL,
  description         TEXT NOT NULL,
  voice_note_url      TEXT,
  photo_urls          TEXT[] DEFAULT '{}',
  status              warranty_claim_status NOT NULL DEFAULT 'open',
  assigned_supervisor UUID REFERENCES users(id),
  resolved_at         TIMESTAMPTZ,
  resolution_notes    TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by          UUID NOT NULL
);

-- ============================================================
-- GROUP 20 — DRAWING MANAGER (from Doc 03 Addendum)
-- ============================================================

CREATE TABLE drawings (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id            UUID NOT NULL,
  name              TEXT NOT NULL,
  category          TEXT NOT NULL DEFAULT 'general', -- 'general' | 'structural' | 'electrical' | 'plumbing' | 'joinery'
  description       TEXT,
  current_revision  INTEGER NOT NULL DEFAULT 1,
  status            drawing_status NOT NULL DEFAULT 'draft',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by        UUID NOT NULL,
  updated_by        UUID,
  deleted_at        TIMESTAMPTZ,
  deleted_by        UUID
);

CREATE TABLE drawing_revisions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  drawing_id      UUID NOT NULL REFERENCES drawings(id),
  org_id          UUID NOT NULL,
  revision_number INTEGER NOT NULL,
  file_url        TEXT NOT NULL,
  file_name       TEXT NOT NULL,
  revision_note   TEXT,
  is_current      BOOLEAN NOT NULL DEFAULT true,
  status          drawing_status NOT NULL DEFAULT 'issued',
  uploaded_by     UUID NOT NULL REFERENCES users(id),
  uploaded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(drawing_id, revision_number)
);

CREATE TABLE drawing_assignments (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  drawing_id        UUID NOT NULL REFERENCES drawings(id),
  revision_id       UUID NOT NULL REFERENCES drawing_revisions(id),
  org_id            UUID NOT NULL,
  assignment_type   drawing_assignment_type NOT NULL,
  project_id        UUID REFERENCES projects(id),
  production_job_id UUID REFERENCES production_jobs(id),
  subcontractor_id  UUID REFERENCES users(id),
  user_id           UUID REFERENCES users(id),
  note_to_recipients TEXT,
  note_voice_url    TEXT,
  assigned_by       UUID NOT NULL REFERENCES users(id),
  assigned_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at        TIMESTAMPTZ,
  last_viewed_by    JSONB DEFAULT '{}'  -- {user_id: timestamp}
);

-- ============================================================
-- GROUP 21 — PROCUREMENT (from Doc 03 Addendum)
-- ============================================================

CREATE TABLE suppliers (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id            UUID NOT NULL,
  name              TEXT NOT NULL,
  contact_name      TEXT,
  whatsapp_number   TEXT,
  email             TEXT,
  account_number    TEXT,
  payment_terms     TEXT,
  supply_categories TEXT[] DEFAULT '{}',
  notes             TEXT,
  is_active         BOOLEAN NOT NULL DEFAULT true,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by        UUID NOT NULL,
  deleted_at        TIMESTAMPTZ
);

CREATE TABLE requirements (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id                UUID NOT NULL,
  item_name             TEXT NOT NULL,
  quantity_needed       NUMERIC(12,2) NOT NULL,
  unit                  TEXT NOT NULL DEFAULT 'units',
  urgency               requirement_urgency NOT NULL DEFAULT 'normal',
  source                requirement_source NOT NULL DEFAULT 'staff_raised',
  status                requirement_status NOT NULL DEFAULT 'pending',
  project_id            UUID REFERENCES projects(id),
  production_job_id     UUID REFERENCES production_jobs(id),
  raised_by             UUID REFERENCES users(id),
  purchase_order_id     UUID,  -- FK to purchase_orders (added after PO table created)
  preferred_supplier_id UUID REFERENCES suppliers(id),
  notes                 TEXT,
  notes_voice_url       TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at            TIMESTAMPTZ
);

-- Auto-generating PO numbers
CREATE SEQUENCE IF NOT EXISTS po_number_seq START 1;

CREATE TABLE purchase_orders (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id                UUID NOT NULL,
  po_number             TEXT NOT NULL UNIQUE DEFAULT ('PO-' || EXTRACT(YEAR FROM NOW())::TEXT || '-' || LPAD(nextval('po_number_seq')::TEXT, 3, '0')),
  supplier_id           UUID NOT NULL REFERENCES suppliers(id),
  status                po_status NOT NULL DEFAULT 'draft',
  delivery_address      TEXT,
  required_by_date      DATE,
  notes_to_supplier     TEXT,
  notes_internal        TEXT,
  subtotal              NUMERIC(12,2),
  vat_amount            NUMERIC(12,2),
  total_amount          NUMERIC(12,2),
  sent_at               TIMESTAMPTZ,
  sent_via              TEXT[] DEFAULT '{}',  -- ['whatsapp', 'email']
  sent_by               UUID REFERENCES users(id),
  approved_by           UUID REFERENCES users(id),
  approved_at           TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by            UUID NOT NULL,
  deleted_at            TIMESTAMPTZ
);

-- Update requirements FK now that purchase_orders exists
ALTER TABLE requirements ADD CONSTRAINT fk_requirements_po
  FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id);

CREATE TABLE po_line_items (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id   UUID NOT NULL REFERENCES purchase_orders(id),
  org_id              UUID NOT NULL,
  requirement_id      UUID REFERENCES requirements(id),
  item_description    TEXT NOT NULL,
  quantity_ordered    NUMERIC(12,2) NOT NULL,
  quantity_received   NUMERIC(12,2) NOT NULL DEFAULT 0,
  unit                TEXT NOT NULL DEFAULT 'units',
  unit_price          NUMERIC(12,2),
  total_price         NUMERIC(12,2),
  project_id          UUID REFERENCES projects(id),
  production_job_id   UUID REFERENCES production_jobs(id),
  sort_order          INTEGER NOT NULL DEFAULT 0,
  received_at         TIMESTAMPTZ,
  received_by         UUID REFERENCES users(id),
  receipt_condition   TEXT,
  receipt_photo_url   TEXT,
  shortage_flagged    BOOLEAN NOT NULL DEFAULT false,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GROUP 22 — INVENTORY (from Doc 03 Addendum)
-- ============================================================

CREATE TABLE stock_items (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id                UUID NOT NULL,
  branch_id             UUID REFERENCES branches(id),
  name                  TEXT NOT NULL,
  category              TEXT NOT NULL DEFAULT 'hardware' CHECK (category IN ('hardware', 'consumables', 'boards', 'other')),
  unit                  TEXT NOT NULL DEFAULT 'units',
  current_quantity      NUMERIC(12,2) NOT NULL DEFAULT 0,
  minimum_quantity      NUMERIC(12,2) NOT NULL DEFAULT 0,
  reorder_quantity      NUMERIC(12,2),
  preferred_supplier_id UUID REFERENCES suppliers(id),
  last_purchase_price   NUMERIC(12,2),
  status                stock_status NOT NULL DEFAULT 'ok',
  is_project_specific   BOOLEAN NOT NULL DEFAULT false,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by            UUID NOT NULL,
  deleted_at            TIMESTAMPTZ
);

-- IMMUTABLE: Stock movement ledger
CREATE TABLE stock_movements (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_item_id       UUID NOT NULL REFERENCES stock_items(id),
  org_id              UUID NOT NULL,
  branch_id           UUID REFERENCES branches(id),
  movement_type       stock_movement_type NOT NULL,
  quantity            NUMERIC(12,2) NOT NULL,
  quantity_before     NUMERIC(12,2) NOT NULL,
  quantity_after      NUMERIC(12,2) NOT NULL,
  project_id          UUID REFERENCES projects(id),
  production_job_id   UUID REFERENCES production_jobs(id),
  purchase_order_id   UUID REFERENCES purchase_orders(id),
  po_line_item_id     UUID REFERENCES po_line_items(id),
  recorded_by         UUID NOT NULL REFERENCES users(id),
  notes               TEXT,
  recorded_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE stocktakes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          UUID NOT NULL,
  branch_id       UUID REFERENCES branches(id),
  conducted_by    UUID NOT NULL REFERENCES users(id),
  started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at    TIMESTAMPTZ,
  notes           TEXT
);

CREATE TABLE stocktake_items (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stocktake_id      UUID NOT NULL REFERENCES stocktakes(id),
  stock_item_id     UUID NOT NULL REFERENCES stock_items(id),
  org_id            UUID NOT NULL,
  system_quantity   NUMERIC(12,2) NOT NULL,
  counted_quantity  NUMERIC(12,2),
  variance          NUMERIC(12,2),
  notes             TEXT
);

-- ============================================================
-- INDEXES for performance on low-spec Android devices
-- ============================================================

CREATE INDEX idx_tasks_project_id ON tasks(project_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_tasks_assigned_to ON tasks USING GIN(assigned_to);
CREATE INDEX idx_tasks_status ON tasks(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_attendance_events_user_date ON attendance_events(user_id, recorded_at);
CREATE INDEX idx_attendance_events_project ON attendance_events(project_id, recorded_at);
CREATE INDEX idx_production_jobs_project ON production_jobs(project_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_deliveries_driver ON deliveries(driver_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_notifications_recipient ON notifications(recipient_id, created_at DESC) WHERE read_at IS NULL;
CREATE INDEX idx_chat_messages_channel ON chat_messages(channel_id, created_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_permission_flags_user ON permission_flags(user_id, flag_code);
CREATE INDEX idx_project_assignments_user ON project_assignments(user_id) WHERE removed_at IS NULL;
CREATE INDEX idx_drawing_assignments_project ON drawing_assignments(project_id) WHERE revoked_at IS NULL;
CREATE INDEX idx_requirements_status ON requirements(org_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_stock_items_org_status ON stock_items(org_id, status) WHERE deleted_at IS NULL;

-- PostGIS index for geo-fence queries (ST_DWithin)
CREATE INDEX idx_attendance_events_location ON attendance_events USING GIST(location);
CREATE INDEX idx_projects_site_location ON projects USING GIST(site_location);
