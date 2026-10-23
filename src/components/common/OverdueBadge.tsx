import { AlertTriangle } from 'lucide-react'
import type { Project } from '@/data/types'
import { cn } from '@/lib/cn'
import { getDeadlineState } from '@/lib/deadline'

interface OverdueBadgeProps {
  project: Pick<Project, 'deadline' | 'status'>
  className?: string
}

/**
 * Tanda untuk project yang lewat deadline tapi belum Completed. Status
 * aslinya tidak diubah otomatis — badge ini yang memberi peringatan.
 */
export function OverdueBadge({ project, className }: OverdueBadgeProps) {
  if (getDeadlineState(project.deadline, project.status) !== 'overdue') return null
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-deadline/10 px-2.5 py-0.5 text-xs font-medium text-deadline',
        className,
      )}
    >
      <AlertTriangle className="size-3" />
      Terlambat
    </span>
  )
}
