import { AlertTriangle } from 'lucide-react'
import { badgeClass } from '@/components/ui/badge'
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
    <span className={cn(badgeClass, 'bg-deadline/10 text-deadline ring-deadline/25', className)}>
      <AlertTriangle className="size-3.5" aria-hidden="true" />
      Terlambat
    </span>
  )
}
