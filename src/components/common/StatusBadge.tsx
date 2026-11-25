import { badgeClass, badgeDotClass } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import type { ProjectStatus } from '@/data/types';

const STATUS_STYLES: Record<ProjectStatus, string> = {
  Planning: 'bg-status-planning/10 text-status-planning ring-status-planning/25',
  Ongoing: 'bg-status-ongoing/10 text-status-ongoing ring-status-ongoing/25',
  Review: 'bg-status-review/10 text-status-review ring-status-review/25',
  Revision: 'bg-status-revision/10 text-status-revision ring-status-revision/25',
  Completed: 'bg-status-completed/10 text-status-completed ring-status-completed/25',
  Delayed: 'bg-status-delayed/10 text-status-delayed ring-status-delayed/25',
};

interface StatusBadgeProps {
  status: ProjectStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span className={cn(badgeClass, STATUS_STYLES[status], className)}>
      <span className={cn(badgeDotClass, status === 'Ongoing' && 'animate-pulse')} aria-hidden="true" />
      {status}
    </span>
  );
}
