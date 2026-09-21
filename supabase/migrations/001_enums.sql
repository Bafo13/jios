-- ============================================================
-- JIOS Phase 1 — Migration 001: PostgreSQL Enum Types
-- Run this first — all other migrations depend on these enums
-- ============================================================

-- User roles
CREATE TYPE user_role AS ENUM (
  'director',
  'supervisor',
  'field_staff',
  'factory_staff',
  'driver',
  'drawing_manager',
  'subcontractor'
);

-- Service types (15 types from Product Doc)
CREATE TYPE service_type AS ENUM (
  'kitchen_renovation',
  'bedroom_cupboards',
  'bathroom_renovation',
  'full_home_renovation',
  'painting',
  'waterproofing',
  'tiling',
  'roofing',
  'shopfitting',
  'plumbing',
  'electrical',
  'rope_access',
  'steel_fabrication',
  'solar_installation',
  'cctv_access_control'
);

-- Project status
CREATE TYPE project_status AS ENUM (
  'draft',
  'active',
  'on_hold',
  'snag',
  'handover',
  'complete',
  'archived'
);

-- Task priority
CREATE TYPE task_priority AS ENUM (
  'urgent',
  'normal',
  'flexible'
);

-- Task status (full state machine from Doc 03 Section 5)
CREATE TYPE task_status AS ENUM (
  'not_started',
  'locked',
  'quality_hold',
  'in_progress',
  'awaiting_review',
  'rework_required',
  'complete'
);

-- Production job status
CREATE TYPE production_job_status AS ENUM (
  'not_started',
  'in_progress',
  'quality_hold',
  'set_out_review',
  'approved',
  'packing',
  'ready_dispatch',
  'dispatched',
  'complete'
);

-- Production stage status
CREATE TYPE stage_status AS ENUM (
  'not_started',
  'in_progress',
  'awaiting_review',
  'rework_required',
  'complete'
);

-- Delivery status
CREATE TYPE delivery_status AS ENUM (
  'scheduled',
  'loading',
  'in_transit',
  'arrived',
  'confirming',
  'complete',
  'failed'
);

-- Vehicle check type
CREATE TYPE vehicle_check_type AS ENUM (
  'pre_departure',
  'return'
);

-- Fuel level
CREATE TYPE fuel_level AS ENUM (
  'full',
  'three_quarter',
  'half',
  'quarter',
  'low'
);

-- Attendance event type
CREATE TYPE attendance_event_type AS ENUM (
  'clock_in',
  'clock_out',
  'break_start',
  'break_end',
  'site_transfer'
);

-- Notification priority level
CREATE TYPE notification_priority AS ENUM (
  'L1_info',
  'L2_action',
  'L3_critical',
  'L4_emergency'
);

-- Variation status
CREATE TYPE variation_status AS ENUM (
  'pending',
  'approved',
  'rejected',
  'client_notified'
);

-- Drawing status
CREATE TYPE drawing_status AS ENUM (
  'draft',
  'issued',
  'superseded',
  'archived'
);

-- Drawing issue status
CREATE TYPE drawing_issue_status AS ENUM (
  'open',
  'in_review',
  'resolved',
  'closed'
);

-- Stock movement type
CREATE TYPE stock_movement_type AS ENUM (
  'in',
  'out',
  'adjustment'
);

-- Stock status
CREATE TYPE stock_status AS ENUM (
  'ok',
  'low',
  'critical',
  'zero'
);

-- Purchase order status
CREATE TYPE po_status AS ENUM (
  'draft',
  'pending_approval',
  'approved',
  'sent',
  'partially_received',
  'complete',
  'cancelled'
);

-- Requirement urgency
CREATE TYPE requirement_urgency AS ENUM (
  'urgent',
  'normal',
  'planned'
);

-- Requirement source
CREATE TYPE requirement_source AS ENUM (
  'staff_raised',
  'template_suggestion',
  'inventory_alert',
  'justin_direct'
);

-- Requirement status
CREATE TYPE requirement_status AS ENUM (
  'pending',
  'added_to_po',
  'ordered',
  'received',
  'cancelled'
);

-- AI action taken
CREATE TYPE ai_action AS ENUM (
  'answered',
  'escalated',
  'approved',
  'held'
);

-- Daily report status
CREATE TYPE report_status AS ENUM (
  'draft',
  'submitted',
  'read'
);

-- Chat message type
CREATE TYPE chat_message_type AS ENUM (
  'text',
  'voice_note',
  'system',
  'ai_response',
  'photo'
);

-- Incident type
CREATE TYPE incident_type AS ENUM (
  'near_miss',
  'injury',
  'property_damage',
  'theft',
  'fire',
  'equipment_failure',
  'other'
);

-- Warranty claim status
CREATE TYPE warranty_claim_status AS ENUM (
  'open',
  'in_progress',
  'resolved',
  'closed'
);

-- Drawing assignment type
CREATE TYPE drawing_assignment_type AS ENUM (
  'project',
  'production_job',
  'subcontractor',
  'user'
);

-- Material request status
CREATE TYPE material_request_status AS ENUM (
  'pending',
  'approved',
  'rejected',
  'procured'
);
