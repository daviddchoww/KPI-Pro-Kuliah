import { ROLE_LABELS } from '@/constants/statuses';
import { cn } from '@/lib/cn';
import type { Role } from '@/data/types';

const ROLE_STYLES: Record<Role, string> = {
  employee: 'bg-role-employee/10 text-role-employee',
  supervisor: 'bg-role-supervisor/10 text-role-supervisor',
  manager: 'bg-role-manager/10 text-role-manager',
  admin: 'bg-role-admin/10 text-role-admin',
};

interface RoleBadgeProps {
  role: Role;
  className?: string;
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        ROLE_STYLES[role],
        className,
      )}
    >
      {ROLE_LABELS[role]}
    </span>
  );
}
