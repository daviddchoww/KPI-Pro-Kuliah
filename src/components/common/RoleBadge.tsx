import { badgeClass } from '@/components/ui/badge';
import { ROLE_LABELS } from '@/constants/statuses';
import { cn } from '@/lib/cn';
import type { Role } from '@/data/types';

const ROLE_STYLES: Record<Role, string> = {
  employee: 'bg-role-employee/10 text-role-employee ring-role-employee/25',
  supervisor: 'bg-role-supervisor/10 text-role-supervisor ring-role-supervisor/25',
  manager: 'bg-role-manager/10 text-role-manager ring-role-manager/25',
  admin: 'bg-role-admin/10 text-role-admin ring-role-admin/25',
};

interface RoleBadgeProps {
  role: Role;
  className?: string;
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  return <span className={cn(badgeClass, ROLE_STYLES[role], className)}>{ROLE_LABELS[role]}</span>;
}
