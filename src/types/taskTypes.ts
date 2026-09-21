// ============================================================
// JIOS — Task Types
// Shared TypeScript types for the Task Management system
// Used by supervisor, field staff, and director screens
// ============================================================

// ── Task Status ───────────────────────────────────────────────

export type TaskStatus =
  | 'not_started'
  | 'locked'
  | 'quality_hold'
  | 'in_progress'
  | 'awaiting_review'
  | 'rework_required'
  | 'complete';

export type TaskPriority = 'urgent' | 'normal' | 'flexible';

export type SnagStatus = 'open' | 'in_progress' | 'fixed' | 'closed';

export type SnagSeverity = 'minor' | 'major' | 'critical';

// ── Display Config ────────────────────────────────────────────

export interface StatusConfig {
  label: string;
  colour: string;
  bgColour: string;
  icon: string;
}

export const TASK_STATUS_CONFIG: Record<TaskStatus, StatusConfig> = {
  not_started:     { label: 'Not Started',     colour: '#5C7A6E', bgColour: '#1A2920', icon: '⏳' },
  locked:          { label: 'Locked',           colour: '#5C7A6E', bgColour: '#1A2920', icon: '🔒' },
  quality_hold:    { label: 'Quality Hold',     colour: '#F39C12', bgColour: '#3B2C0A', icon: '⚠️' },
  in_progress:     { label: 'In Progress',      colour: '#3498DB', bgColour: '#0A1F3B', icon: '🔵' },
  awaiting_review: { label: 'Awaiting Review',  colour: '#F39C12', bgColour: '#3B2C0A', icon: '👁️' },
  rework_required: { label: 'Rework',           colour: '#E74C3C', bgColour: '#3B100A', icon: '🔄' },
  complete:        { label: 'Complete',          colour: '#2ECC71', bgColour: '#0F3B22', icon: '✅' },
};

export const TASK_PRIORITY_CONFIG: Record<TaskPriority, StatusConfig> = {
  urgent:   { label: 'Urgent',   colour: '#E74C3C', bgColour: '#3B100A', icon: '🔴' },
  normal:   { label: 'Normal',   colour: '#3498DB', bgColour: '#0A1F3B', icon: '🔵' },
  flexible: { label: 'Flexible', colour: '#2ECC71', bgColour: '#0F3B22', icon: '🟢' },
};

export const SNAG_STATUS_CONFIG: Record<SnagStatus, StatusConfig> = {
  open:        { label: 'Open',        colour: '#E74C3C', bgColour: '#3B100A', icon: '🔴' },
  in_progress: { label: 'In Progress', colour: '#F39C12', bgColour: '#3B2C0A', icon: '🟡' },
  fixed:       { label: 'Fixed',       colour: '#3498DB', bgColour: '#0A1F3B', icon: '🔵' },
  closed:      { label: 'Closed',      colour: '#2ECC71', bgColour: '#0F3B22', icon: '✅' },
};

export const SNAG_SEVERITY_CONFIG: Record<SnagSeverity, StatusConfig> = {
  minor:    { label: 'Minor',    colour: '#F39C12', bgColour: '#3B2C0A', icon: '⚡' },
  major:    { label: 'Major',    colour: '#E67E22', bgColour: '#3B1F0A', icon: '🔶' },
  critical: { label: 'Critical', colour: '#E74C3C', bgColour: '#3B100A', icon: '🔴' },
};

// ── Checklist Item ────────────────────────────────────────────

export interface ChecklistItem {
  id: string;
  item: string;
  required: boolean;
  checked?: boolean;
}

// ── Task ──────────────────────────────────────────────────────

export interface Task {
  id: string;
  project_id: string;
  org_id: string;
  name: string;
  instructions: string | null;
  instructions_voice_url: string | null;
  assigned_to: string[];
  priority: TaskPriority;
  status: TaskStatus;
  estimated_hours: number | null;
  delivery_dependency_id: string | null;
  linked_package_id: string | null;
  acknowledgement_required: boolean;
  ppe_required: string[];
  tools_required: string[];
  checklist_items: ChecklistItem[];
  reference_photo_url: string | null;
  due_date: string | null;
  started_at: string | null;
  completed_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  rework_count: number;
  created_at: string;
  updated_at: string;
  created_by: string;

  // Joined fields (from queries)
  assignees?: TaskAssignee[];
  project?: { name: string; service_type: string };
}

export interface TaskAssignee {
  id: string;
  first_name: string;
  last_name: string;
  profile_photo_url: string | null;
}

// ── Task Completion ───────────────────────────────────────────

export interface TaskCompletion {
  id: string;
  task_id: string;
  org_id: string;
  user_id: string;
  photo_urls: string[];
  voice_note_url: string | null;
  checklist_items: ChecklistItem[];
  submitted_at: string;

  // Joined
  user?: { first_name: string; last_name: string; profile_photo_url: string | null };
}

// ── Task Rework Event (IMMUTABLE) ─────────────────────────────

export interface TaskReworkEvent {
  id: string;
  task_id: string;
  org_id: string;
  returned_by: string;
  reason_voice_url: string | null;
  reason_text: string | null;
  reason_photo_url?: string | null;
  returned_at: string;

  // Joined
  reviewer?: { first_name: string; last_name: string };
}

// ── Task Acknowledgement (IMMUTABLE) ──────────────────────────

export interface TaskAcknowledgement {
  id: string;
  task_id: string;
  user_id: string;
  org_id: string;
  acknowledged_at: string;
  device_id: string | null;
}

// ── Snag Item ─────────────────────────────────────────────────

export interface SnagItem {
  id: string;
  project_id: string;
  org_id: string;
  task_id: string | null;
  description: string;
  voice_note_url: string | null;
  photo_url: string | null;
  status: SnagStatus;
  severity: SnagSeverity;
  assigned_to: string | null;
  deadline: string | null;
  fixed_at: string | null;
  fix_photo_url: string | null;
  fix_voice_url: string | null;
  created_at: string;
  updated_at: string;
  created_by: string;

  // Joined
  assignee?: { first_name: string; last_name: string; profile_photo_url: string | null };
  project?: { name: string };
}

// ── Template Types ────────────────────────────────────────────

export interface ServiceTemplate {
  id: string;
  org_id: string | null;
  service_type: string;
  name: string;
  is_system_default: boolean;
}

export interface TemplateTask {
  id: string;
  template_id: string;
  name: string;
  instructions: string | null;
  estimated_hours: number | null;
  sort_order: number;
  ppe_items: string[];
  tools_required: string[];
  is_universal: boolean;
  checklist_items?: ChecklistItem[];
}

// ── Batch Task Creation ───────────────────────────────────────

export interface BatchTaskDraft {
  templateTaskId: string;
  name: string;
  instructions: string | null;
  assigned_to: string[];
  priority: TaskPriority;
  estimated_hours: number | null;
  ppe_required: string[];
  tools_required: string[];
  checklist_items: ChecklistItem[];
}
