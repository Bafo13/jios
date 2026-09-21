// ============================================================
// JIOS Design System — Theme
// Combined export for single-import usage throughout the app
// ============================================================

export { Colors } from './colors';
export { FontFamily, FontWeight, FontSize, LineHeight, LetterSpacing, TextStyles } from './typography';
export { Spacing, Radius, Shadows, Duration } from './spacing';

// Role-related constants
export const UserRoles = {
  DIRECTOR: 'director',
  SUPERVISOR: 'supervisor',
  FIELD_STAFF: 'field_staff',
  FACTORY: 'factory',
  DRIVER: 'driver',
} as const;

export type UserRole = typeof UserRoles[keyof typeof UserRoles];

// Permission flag codes (P01–P24 as per spec)
export const PermissionFlags = {
  // Site operations
  P01: 'P01',   // site_access — supervisor site operations
  P02: 'P02',   // task_create — create tasks
  P03: 'P03',   // task_review — quality review pass/fail
  P04: 'P04',   // overtime_approve — approve overtime requests
  P05: 'P05',   // snag_close — close snag items
  P06: 'P06',   // variation_log — log variations
  P07: 'P07',   // daily_report_submit — submit daily reports

  // Factory operations
  P08: 'P08',   // factory_view — view factory section
  P09: 'P09',   // factory_job_create — create production jobs
  P10: 'P10',   // stage_review — quality gate approve/return
  P11: 'P11',   // set_out_approve — factory set out approval
  P12: 'P12',   // drawing_manage — drawing manager access
  P13: 'P13',   // drawing_issue_resolve — resolve drawing issues

  // Delivery operations
  P14: 'P14',   // delivery_view — view delivery section
  P15: 'P15',   // delivery_schedule — schedule deliveries
  P16: 'P16',   // delivery_create — create deliveries
  P17: 'P17',   // vehicle_approve_unsafe — approve unsafe vehicle departure

  // Admin
  P18: 'P18',   // user_manage — manage users
  P19: 'P19',   // permission_manage — grant/revoke permissions
  P20: 'P20',   // project_create — create projects
  P21: 'P21',   // procurement_manage — procurement & POs
  P22: 'P22',   // inventory_manage — stock management
  P23: 'P23',   // subcontractor_manage — subcontractor CIDB
  P24: 'P24',   // warranty_manage — handover & warranty
} as const;

export type PermissionFlag = typeof PermissionFlags[keyof typeof PermissionFlags];
