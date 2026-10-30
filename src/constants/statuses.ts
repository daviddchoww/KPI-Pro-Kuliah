import type { PhaseStatus, ProjectStatus, Role } from '@/data/types';

export const PROJECT_STATUSES: ProjectStatus[] = [
  'Planning',
  'Ongoing',
  'Review',
  'Revision',
  'Completed',
  'Delayed',
];

export const PHASE_STATUSES: PhaseStatus[] = ['Not Started', 'In Progress', 'Done'];

export const ROLES: Role[] = ['employee', 'supervisor', 'manager', 'admin'];

export const ROLE_LABELS: Record<Role, string> = {
  employee: 'Karyawan',
  supervisor: 'Supervisor',
  manager: 'HR/PM',
  admin: 'Admin',
};
