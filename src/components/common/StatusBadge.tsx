import { cn } from '@/lib/cn';
import type { ProjectStatus } from '@/data/types';

const STATUS_STYLES: Record<ProjectStatus, string> = {
  Planning: 'bg-status-planning/10 text-status-planning',
  Ongoing: 'bg-status-ongoing/10 text-status-ongoing',
  Review: 'bg-status-review/10 text-status-review',
  Revision: 'bg-status-revision/10 text-status-revision',
  Completed: 'bg-status-completed/10 text-status-completed',
  Delayed: 'bg-status-delayed/10 text-status-delayed',
};

interface StatusBadgeProps {
  status: ProjectStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        STATUS_STYLES[status],
        className,
      )}
    >
      {status}
    </span>
  );
}
