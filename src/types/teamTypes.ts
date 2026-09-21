import type { UserRole } from '../constants/theme';

export interface TeamMember {
  id: string;
  org_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  permissions: string[];
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const ALL_PERMISSIONS = [
  { code: 'P01', label: 'Site Access', description: 'Access to site operations and supervisory tasks' },
  { code: 'P02', label: 'Task Create', description: 'Can create new tasks' },
  { code: 'P03', label: 'Task Assign', description: 'Can assign tasks to field staff' },
  { code: 'P04', label: 'Task Complete', description: 'Can mark tasks complete' },
  { code: 'P05', label: 'Snag Create', description: 'Can log new snags' },
  { code: 'P06', label: 'Snag Resolve', description: 'Can resolve snags' },
  { code: 'P07', label: 'Drawing View', description: 'Can view site drawings' },
  { code: 'P08', label: 'Drawing Upload', description: 'Can upload drawing revisions' },
  { code: 'P09', label: 'Material Request', description: 'Can submit material requests' },
  { code: 'P10', label: 'Variation Create', description: 'Can raise variation orders' },
  { code: 'P11', label: 'Approval Grant', description: 'Can approve requests (Director only)' },
  { code: 'P12', label: 'Factory View', description: 'Can view factory production jobs' },
  { code: 'P13', label: 'Factory Manage', description: 'Can manage and progress production stages' },
  { code: 'P14', label: 'Delivery Drive', description: 'Can conduct delivery runs' },
  { code: 'P15', label: 'Delivery Schedule', description: 'Can schedule new deliveries' },
  { code: 'P16', label: 'Report View', description: 'Can view project reports' },
  { code: 'P17', label: 'Report Create', description: 'Can create and submit reports' },
  { code: 'P18', label: 'AI Access', description: 'Can use the AI assistant' },
  { code: 'P19', label: 'Chat', description: 'Can use project chat' },
  { code: 'P20', label: 'Incident Report', description: 'Can report safety incidents' },
  { code: 'P21', label: 'Team View', description: 'Can view team member profiles' },
  { code: 'P22', label: 'Team Manage', description: 'Can edit team roles and permissions' },
  { code: 'P23', label: 'Attendance Mark', description: 'Can mark attendance for others' },
  { code: 'P24', label: 'Finance View', description: 'Can view financial milestones' },
] as const;
