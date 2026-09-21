export type LeaveType = 'annual' | 'sick' | 'family' | 'unpaid' | 'other';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';
export type HandoverStatus = 'draft' | 'in_review' | 'signed' | 'complete';
export type WarrantyStatus = 'active' | 'claimed' | 'expired' | 'void';

export interface ComplianceDoc {
  name: string;
  url: string;
  expiry_date: string; // ISO date
}

export interface Subcontractor {
  id: string;
  org_id: string;
  company_name: string;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  cidb_number: string | null;
  cidb_grade: string | null;
  cidb_expiry_date: string | null; // YYYY-MM-DD
  compliance_docs: ComplianceDoc[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LeaveRequest {
  id: string;
  org_id: string;
  requested_by: string;
  type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string | null;
  status: LeaveStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface HandoverStepData {
  snags_resolved: boolean;
  punch_list_cleared: boolean;
  final_inspection_passed: boolean;
  documents_handed_over: boolean;
  client_walkthrough_done: boolean;
  keys_handed_over: boolean;
  notes?: string;
}

export interface ProjectHandover {
  id: string;
  project_id: string;
  org_id: string;
  status: HandoverStatus;
  step_data: Partial<HandoverStepData>;
  signed_by: string | null;
  signed_at: string | null;
  client_name: string | null;
  client_signature_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Warranty {
  id: string;
  project_id: string;
  org_id: string;
  title: string;
  description: string | null;
  provider: string | null;
  start_date: string;
  expiry_date: string;
  status: WarrantyStatus;
  document_url: string | null;
  claim_notes: string | null;
  created_at: string;
  updated_at: string;
}
