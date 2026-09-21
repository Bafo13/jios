export type ApprovalType = 'variation' | 'material' | 'set_out';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface Approval {
  id: string;
  org_id: string;
  project_id: string;
  type: ApprovalType;
  status: ApprovalStatus;
  title: string;
  description: string | null;
  cost_amount: number | null;
  photos: string[];
  stock_context: any;
  requested_by: string;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;

  // Joined fields
  projects?: {
    id: string;
    name: string;
  };
  requester?: {
    id: string;
    first_name: string;
    last_name: string;
    role: string;
  };
}

export interface ProjectHealthScore {
  projectId: string;
  projectName: string;
  score: number; // 0-100
  breakdown: {
    openSnags: number;
    overdueTasks: number;
    attendanceRate: number;
    pendingApprovals: number;
  };
  trend: number[]; // 7-day history
}

export interface CommandCentreData {
  healthScores: ProjectHealthScore[];
  pendingApprovalsCount: number;
  activeDeliveries: number;
  factoryStages: number;
}
