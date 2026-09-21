export type ClockInMethod = 'gps' | 'qr_code' | 'manual';

export interface AttendanceLog {
  id: string;
  org_id: string;
  project_id: string;
  user_id: string;
  clock_in_time: string;
  clock_out_time: string | null;
  clock_in_method: ClockInMethod;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export interface SiteInduction {
  id: string;
  org_id: string;
  project_id: string;
  user_id: string;
  completed_at: string;
  signature_url: string | null;
}

export interface ToolboxTalk {
  id: string;
  org_id: string;
  project_id: string;
  created_by: string;
  topic: string;
  content: string;
  date: string;
  created_at: string;
}

export interface ToolboxTalkAcknowledgement {
  id: string;
  toolbox_talk_id: string;
  user_id: string;
  acknowledged_at: string;
}

export interface DailyStartupLog {
  id: string;
  org_id: string;
  project_id: string;
  user_id: string;
  date: string;
  attendance_id: string | null;
  ppe_confirmed: boolean;
  fit_for_work: boolean;
  induction_id: string | null;
  toolbox_talk_id: string | null;
  completed_at: string;
}
