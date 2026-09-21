export type ProductionJobStatus = 
  | 'not_started'
  | 'in_progress'
  | 'quality_hold'
  | 'set_out_review'
  | 'approved'
  | 'packing'
  | 'ready_dispatch'
  | 'dispatched'
  | 'complete';

export type StageStatus = 
  | 'not_started'
  | 'in_progress'
  | 'awaiting_review'
  | 'rework_required'
  | 'complete';

export interface ProductionJob {
  id: string;
  project_id: string;
  org_id: string;
  job_number: string;
  status: ProductionJobStatus;
  assigned_to: string | null;
  delivery_date: string | null;
  notes: string | null;
  set_out_photos: string[];
  set_out_submitted_at: string | null;
  set_out_approved_at: string | null;
  set_out_approved_by: string | null;
  approved_for_dispatch_at: string | null;
  approved_for_dispatch_by: string | null;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string | null;
  
  // Joined properties
  production_stages?: ProductionStage[];
  project?: { name: string };
  assigned_user?: { first_name: string; last_name: string };
}

export interface ProductionStage {
  id: string;
  job_id: string;
  org_id: string;
  stage_number: number;
  stage_name: string;
  status: StageStatus;
  completion_photos: string[];
  quality_checklist_items: Array<{ item: string; checked: boolean }>;
  voice_note_url: string | null;
  submitted_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  rework_reason: string | null;
  rework_voice_url: string | null;
}
