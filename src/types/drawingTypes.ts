export type DrawingCategory = 'general' | 'structural' | 'electrical' | 'plumbing' | 'joinery';
export type DrawingStatus = 'draft' | 'issued' | 'superseded' | 'on_hold' | 'archived';
export type DrawingAssignmentType = 'project' | 'production_job' | 'subcontractor' | 'user';

export interface Drawing {
  id: string;
  org_id: string;
  name: string;
  category: DrawingCategory;
  description: string | null;
  current_revision: number;
  status: DrawingStatus;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
}

export interface DrawingRevision {
  id: string;
  drawing_id: string;
  org_id: string;
  revision_number: number;
  file_url: string;
  file_name: string;
  revision_note: string | null;
  is_current: boolean;
  status: DrawingStatus;
  uploaded_by: string;
  uploaded_at: string;
  
  // Joined fields
  drawing?: Drawing;
}

export interface DrawingAssignment {
  id: string;
  drawing_id: string;
  revision_id: string;
  org_id: string;
  assignment_type: DrawingAssignmentType;
  project_id: string | null;
  production_job_id: string | null;
  subcontractor_id: string | null;
  user_id: string | null;
  note_to_recipients: string | null;
  note_voice_url: string | null;
  assigned_by: string;
  assigned_at: string;
  revoked_at: string | null;
  last_viewed_by: Record<string, string>; // user_id -> timestamp
  
  // Joined fields
  drawing?: Drawing;
  revision?: DrawingRevision;
}
