export type ReportStatus = 'draft' | 'submitted';
export type TemplateType = 'task' | 'snag' | 'material' | 'checklist';

export interface Report {
  id: string;
  org_id: string;
  project_id: string;
  submitted_by: string;
  report_date: string; // YYYY-MM-DD
  status: ReportStatus;
  voice_summary_url: string | null;
  compiled_data: {
    tasks: { id: string; title: string; status: string }[];
    snags: { id: string; description: string; status: string }[];
    materials: { id: string; description: string; qty: number; unit: string }[];
    attendance: { present: number; absent: number; total: number };
    anomalies: string[];
  };
  created_at: string;
  updated_at: string;
}

export interface Template {
  id: string;
  org_id: string;
  created_by: string;
  name: string;
  type: TemplateType;
  content: any; // Flexible JSON for checklist items, standard materials, etc.
  is_public: boolean;
  created_at: string;
  updated_at: string;
}
